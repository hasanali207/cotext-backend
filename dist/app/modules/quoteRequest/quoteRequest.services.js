"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuoteRequestServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const sendEmail_1 = require("../../../helpers/sendEmail");
const verifyTurnstile_1 = require("../../../helpers/verifyTurnstile");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const roles_1 = require("../rbac/roles");
const quoteRequest_constant_1 = require("./quoteRequest.constant");
const FRONTEND_URL = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
const DAY_MS = 24 * 60 * 60 * 1000;
const listInclude = {
    assignedTo: { select: { id: true, name: true, email: true } },
    customer: { select: { id: true, customerNumber: true, name: true } },
};
// ---------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------
const companyInfo = async () => {
    const setting = await prisma_1.default.companySetting.findUnique({
        where: { id: "default" },
        select: { companyName: true, email: true, phone: true },
    });
    return {
        name: setting?.companyName || "COTEX",
        email: setting?.email || null,
        phone: setting?.phone || null,
    };
};
const digitsOf = (value) => value.replace(/\D/g, "");
// "+237 696 65 81 57" -> "+237696658157"
const normalizePhone = (value) => {
    const trimmed = value.trim();
    return `${trimmed.startsWith("+") ? "+" : ""}${digitsOf(trimmed)}`;
};
// DEV-000001
const nextQuoteNumber = async (tx) => {
    const sequence = await tx.sequence.upsert({
        where: { key: quoteRequest_constant_1.QUOTE_SEQUENCE_KEY },
        update: { lastValue: { increment: 1 } },
        create: { key: quoteRequest_constant_1.QUOTE_SEQUENCE_KEY, lastValue: 1 },
    });
    return `${quoteRequest_constant_1.QUOTE_PREFIX}-${String(sequence.lastValue).padStart(6, "0")}`;
};
// Same rules as the customer module (CUS-000001), and skips numbers already used
const nextCustomerNumber = async (tx) => {
    const setting = await tx.companySetting.findUnique({
        where: { id: "default" },
        select: { customerPrefix: true },
    });
    const prefix = setting?.customerPrefix || "CUS";
    for (let attempt = 0; attempt < 50; attempt += 1) {
        const sequence = await tx.sequence.upsert({
            where: { key: quoteRequest_constant_1.CUSTOMER_SEQUENCE_KEY },
            update: { lastValue: { increment: 1 } },
            create: { key: quoteRequest_constant_1.CUSTOMER_SEQUENCE_KEY, lastValue: 1 },
        });
        const number = `${prefix}-${String(sequence.lastValue).padStart(6, "0")}`;
        const taken = await tx.customer.findUnique({
            where: { customerNumber: number },
            select: { id: true },
        });
        if (!taken)
            return number;
    }
    throw new ApiErrors_1.default(http_status_1.default.INTERNAL_SERVER_ERROR, "Could not create a customer number");
};
const dateOrNull = (value) => {
    if (!value)
        return null;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};
// older website forms sent { type, qty } instead of { service, weightKg }
const legacyService = (type) => {
    const value = String(type || "").toUpperCase();
    return quoteRequest_constant_1.QUOTE_SERVICES.includes(value)
        ? value
        : null;
};
const serviceLabel = (service, locale) => quoteRequest_constant_1.QUOTE_SERVICE_LABEL[service]?.[locale] ?? service;
// Customers that look like the person who asked (same email, or same last 8 phone digits)
const findMatchingCustomers = async (email, phone) => {
    const digits = digitsOf(phone);
    return prisma_1.default.customer.findMany({
        where: {
            OR: [
                ...(email
                    ? [{ email: { equals: email, mode: "insensitive" } }]
                    : []),
                ...(digits.length >= 8
                    ? [{ phone: { contains: digits.slice(-8) } }]
                    : []),
            ],
        },
        select: {
            id: true,
            customerNumber: true,
            name: true,
            companyName: true,
            email: true,
            phone: true,
            city: true,
            isActive: true,
        },
        take: 5,
    });
};
const sendBestEffort = async (mails) => {
    const results = await Promise.allSettled(mails);
    for (const result of results) {
        if (result.status === "rejected")
            console.error("[quoteRequest] email failed", result.reason);
    }
};
// ===============================
// PUBLIC: the website form
// ===============================
const create = async (payload, meta) => {
    const locale = payload.locale === "EN" ? "EN" : "FR";
    const done = {
        message: locale === "EN"
            ? quoteRequest_constant_1.QuoteRequestMessages.SUBMITTED_EN
            : quoteRequest_constant_1.QuoteRequestMessages.SUBMITTED_FR,
        quoteNumber: null,
    };
    // bots fill every field, people never see this one
    if (payload.website && payload.website.trim())
        return done;
    await (0, verifyTurnstile_1.verifyTurnstile)(payload.turnstileToken, meta.ip);
    const phone = normalizePhone(payload.phone);
    const service = (payload.service ??
        legacyService(payload.type) ??
        "OTHER");
    // simple flood guard (a real rate limiter is also on the route)
    if (meta.ip) {
        const recent = await prisma_1.default.quoteRequest.count({
            where: {
                ipAddress: meta.ip,
                createdAt: { gte: new Date(Date.now() - DAY_MS) },
            },
        });
        if (recent >= quoteRequest_constant_1.MAX_QUOTES_PER_IP_PER_DAY)
            return done;
    }
    // the same person pressed "send" twice
    const duplicate = await prisma_1.default.quoteRequest.findFirst({
        where: {
            phone,
            service: service,
            createdAt: { gte: new Date(Date.now() - quoteRequest_constant_1.DUPLICATE_WINDOW_MS) },
        },
        select: { quoteNumber: true },
    });
    if (duplicate)
        return { ...done, quoteNumber: duplicate.quoteNumber };
    const weightKg = payload.weightKg ??
        (payload.qty !== undefined ? Number(payload.qty) || null : null);
    const request = await prisma_1.default.$transaction(async (tx) => {
        const quoteNumber = await nextQuoteNumber(tx);
        return tx.quoteRequest.create({
            data: {
                quoteNumber,
                status: client_1.QuoteStatus.NEW,
                service: service,
                name: payload.name.trim(),
                companyName: payload.companyName,
                email: payload.email ?? null,
                phone,
                origin: payload.origin,
                destination: payload.destination,
                weightKg,
                volumeM3: payload.volumeM3,
                packageCount: payload.packageCount !== null && payload.packageCount !== undefined
                    ? Math.round(payload.packageCount)
                    : null,
                goodsDescription: payload.goodsDescription,
                details: payload.details,
                preferredDate: dateOrNull(payload.preferredDate),
                locale,
                source: payload.source,
                ipAddress: meta.ip || null,
                userAgent: meta.userAgent?.slice(0, 300) || null,
            },
        });
    });
    // emails are best effort: the request is saved either way
    const company = await companyInfo();
    const label = serviceLabel(service, locale);
    const mails = [];
    if (request.email) {
        const fr = locale === "FR";
        mails.push((0, sendEmail_1.sendEmail)({
            to: request.email,
            subject: fr
                ? `${company.name} : votre demande de cotation ${request.quoteNumber}`
                : `${company.name}: your quote request ${request.quoteNumber}`,
            text: fr
                ? `Bonjour ${request.name},\n\nNous avons bien reçu votre demande de cotation (${label}). ` +
                    `Votre numéro de demande est ${request.quoteNumber}. Notre équipe vous recontacte très bientôt.` +
                    (company.phone
                        ? `\n\nBesoin d'aide ? Appelez-nous au ${company.phone}.`
                        : "") +
                    `\n\n${company.name}`
                : `Hello ${request.name},\n\nWe received your quote request (${label}). ` +
                    `Your request number is ${request.quoteNumber}. Our team will contact you shortly.` +
                    (company.phone
                        ? `\n\nNeed help? Call us on ${company.phone}.`
                        : "") +
                    `\n\n${company.name}`,
            html: fr
                ? `<p>Bonjour ${(0, sendEmail_1.escapeHtml)(request.name)},</p>` +
                    `<p>Nous avons bien reçu votre demande de cotation (<strong>${(0, sendEmail_1.escapeHtml)(label)}</strong>).</p>` +
                    `<p>Votre numéro de demande : <strong>${request.quoteNumber}</strong>. Notre équipe vous recontacte très bientôt.</p>` +
                    (company.phone
                        ? `<p>Besoin d'aide ? Appelez-nous au ${(0, sendEmail_1.escapeHtml)(company.phone)}.</p>`
                        : "") +
                    `<p>${(0, sendEmail_1.escapeHtml)(company.name)}</p>`
                : `<p>Hello ${(0, sendEmail_1.escapeHtml)(request.name)},</p>` +
                    `<p>We received your quote request (<strong>${(0, sendEmail_1.escapeHtml)(label)}</strong>).</p>` +
                    `<p>Your request number: <strong>${request.quoteNumber}</strong>. Our team will contact you shortly.</p>` +
                    (company.phone
                        ? `<p>Need help? Call us on ${(0, sendEmail_1.escapeHtml)(company.phone)}.</p>`
                        : "") +
                    `<p>${(0, sendEmail_1.escapeHtml)(company.name)}</p>`,
        }));
    }
    if (company.email) {
        const link = `${FRONTEND_URL}/dashboard/quotes?id=${request.id}`;
        const route = [request.origin, request.destination].filter(Boolean).join(" → ") || "—";
        mails.push((0, sendEmail_1.sendEmail)({
            to: company.email,
            subject: `Nouvelle demande de cotation ${request.quoteNumber} : ${serviceLabel(service, "FR")}`,
            text: `${request.name}${request.companyName ? ` (${request.companyName})` : ""} · ${request.phone}` +
                `${request.email ? ` · ${request.email}` : ""}\nService : ${serviceLabel(service, "FR")}\n` +
                `Itinéraire : ${route}\nPoids : ${request.weightKg ?? "—"} kg\n\n${request.details ?? ""}\n\nOuvrir : ${link}`,
            html: `<p><strong>${(0, sendEmail_1.escapeHtml)(request.name)}</strong>` +
                (request.companyName ? ` (${(0, sendEmail_1.escapeHtml)(request.companyName)})` : "") +
                ` a demandé une cotation.</p>` +
                `<p>${(0, sendEmail_1.escapeHtml)(request.phone)}${request.email ? ` · ${(0, sendEmail_1.escapeHtml)(request.email)}` : ""}<br>` +
                `Service : ${(0, sendEmail_1.escapeHtml)(serviceLabel(service, "FR"))}<br>` +
                `Itinéraire : ${(0, sendEmail_1.escapeHtml)(route)}<br>` +
                `Poids : ${request.weightKg ?? "—"} kg</p>` +
                (request.details ? `<p>${(0, sendEmail_1.escapeHtml)(request.details)}</p>` : "") +
                `<p><a href="${link}">Ouvrir la demande</a></p>`,
        }));
    }
    await sendBestEffort(mails);
    return { ...done, quoteNumber: request.quoteNumber };
};
// ===============================
// STAFF: list
// ===============================
const getAll = async (params, options, actor) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const from = dateOrNull(params.fromDate);
    const to = dateOrNull(params.toDate);
    if (to)
        to.setHours(23, 59, 59, 999);
    const where = {
        ...(params.searchTerm && {
            OR: quoteRequest_constant_1.QUOTE_SEARCHABLE_FIELDS.map((field) => ({
                [field]: { contains: params.searchTerm, mode: "insensitive" },
            })),
        }),
        ...(params.status && { status: params.status }),
        ...(params.service && { service: params.service }),
        ...(params.assignedToId && {
            assignedToId: params.assignedToId === "none" ? null : params.assignedToId,
        }),
        ...(params.mine === "true" && { assignedToId: actor.id }),
        ...(params.open === "true" && {
            status: { in: quoteRequest_constant_1.OPEN_STATUSES },
        }),
        ...(params.open === "false" && {
            status: { in: quoteRequest_constant_1.CLOSED_STATUSES },
        }),
        ...((from || to) && {
            createdAt: { ...(from && { gte: from }), ...(to && { lte: to }) },
        }),
    };
    const orderBy = sortBy && sortOrder && quoteRequest_constant_1.QUOTE_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [data, total] = await Promise.all([
        prisma_1.default.quoteRequest.findMany({
            where,
            skip,
            take: limit,
            orderBy,
            include: listInclude,
        }),
        prisma_1.default.quoteRequest.count({ where }),
    ]);
    return { meta: { page, limit, total }, data };
};
// ===============================
// STAFF: numbers for the top of the page / overview
// ===============================
const getStats = async () => {
    const weekAgo = new Date(Date.now() - 7 * DAY_MS);
    const monthAgo = new Date(Date.now() - 30 * DAY_MS);
    const [byStatus, byService, newThisWeek, last30, wonLast30, unassigned] = await Promise.all([
        prisma_1.default.quoteRequest.groupBy({ by: ["status"], _count: { _all: true } }),
        prisma_1.default.quoteRequest.groupBy({
            by: ["service"],
            where: { createdAt: { gte: monthAgo } },
            _count: { _all: true },
        }),
        prisma_1.default.quoteRequest.count({ where: { createdAt: { gte: weekAgo } } }),
        prisma_1.default.quoteRequest.count({
            where: {
                createdAt: { gte: monthAgo },
                status: { not: client_1.QuoteStatus.SPAM },
            },
        }),
        prisma_1.default.quoteRequest.count({
            where: { createdAt: { gte: monthAgo }, status: client_1.QuoteStatus.WON },
        }),
        prisma_1.default.quoteRequest.count({
            where: {
                assignedToId: null,
                status: { in: quoteRequest_constant_1.OPEN_STATUSES },
            },
        }),
    ]);
    const status = {};
    for (const row of byStatus)
        status[row.status] = row._count._all;
    const service = {};
    for (const row of byService)
        service[row.service] = row._count._all;
    const open = quoteRequest_constant_1.OPEN_STATUSES.reduce((sum, key) => sum + (status[key] ?? 0), 0);
    return {
        total: Object.values(status).reduce((sum, value) => sum + value, 0),
        open,
        newCount: status.NEW ?? 0,
        unassigned,
        newThisWeek,
        last30Days: last30,
        wonLast30Days: wonLast30,
        conversionRate: last30 ? Math.round((wonLast30 / last30) * 1000) / 10 : 0,
        byStatus: status,
        byService: service,
    };
};
// ===============================
// STAFF: one request (+ customers that may be the same person)
// ===============================
const getById = async (id) => {
    const request = await prisma_1.default.quoteRequest.findUnique({
        where: { id },
        include: listInclude,
    });
    if (!request)
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, quoteRequest_constant_1.QuoteRequestMessages.NOT_FOUND);
    const matchingCustomers = request.customerId
        ? []
        : await findMatchingCustomers(request.email, request.phone);
    return { ...request, matchingCustomers };
};
// ===============================
// STAFF: follow up (status, price, notes, assignee, corrections)
// ===============================
const update = async (id, payload, actor) => {
    const old = await prisma_1.default.quoteRequest.findUnique({ where: { id } });
    if (!old)
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, quoteRequest_constant_1.QuoteRequestMessages.NOT_FOUND);
    if (payload.assignedToId) {
        const assignee = await prisma_1.default.user.findUnique({
            where: { id: payload.assignedToId },
            select: { isActive: true, role: true },
        });
        if (!assignee || !assignee.isActive || !roles_1.STAFF.includes(assignee.role)) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, quoteRequest_constant_1.QuoteRequestMessages.ASSIGNEE_INVALID);
        }
    }
    const data = {};
    const copy = [
        "status",
        "assignedToId",
        "quotedAmount",
        "currency",
        "internalNotes",
        "lostReason",
        "name",
        "companyName",
        "email",
        "service",
        "origin",
        "destination",
        "weightKg",
        "volumeM3",
        "goodsDescription",
        "details",
    ];
    for (const key of copy) {
        if (payload[key] !== undefined)
            data[key] = payload[key];
    }
    if (payload.phone !== undefined)
        data.phone = normalizePhone(payload.phone);
    if (payload.packageCount !== undefined) {
        data.packageCount =
            payload.packageCount === null ? null : Math.round(payload.packageCount);
    }
    // dates that follow the status
    if (payload.status && payload.status !== old.status) {
        const closed = quoteRequest_constant_1.CLOSED_STATUSES.includes(payload.status);
        if (payload.status !== "NEW" && !old.contactedAt)
            data.contactedAt = new Date();
        data.closedAt = closed ? new Date() : null;
        if (payload.status !== "LOST" && payload.lostReason === undefined)
            data.lostReason = null;
    }
    // first person to work on it takes it, if nobody was chosen
    if (!old.assignedToId &&
        payload.assignedToId === undefined &&
        payload.status &&
        payload.status !== "NEW") {
        data.assignedToId = actor.id;
    }
    return prisma_1.default.$transaction(async (tx) => {
        const updated = await tx.quoteRequest.update({
            where: { id },
            data,
            include: listInclude,
        });
        const changed = {};
        const before = {};
        for (const key of Object.keys(data)) {
            const oldValue = old[key];
            const newValue = updated[key];
            if (String(oldValue ?? "") !== String(newValue ?? "")) {
                before[key] = oldValue ?? null;
                changed[key] = newValue ?? null;
            }
        }
        if (Object.keys(changed).length) {
            await tx.auditLog.create({
                data: {
                    userId: actor.id,
                    action: "UPDATE",
                    entity: "QuoteRequest",
                    entityId: id,
                    oldData: before,
                    newData: changed,
                },
            });
        }
        return updated;
    });
};
// ===============================
// STAFF: turn the request into a customer (or link an existing one)
// ===============================
const convertToCustomer = async (id, payload, actor) => {
    const request = await prisma_1.default.quoteRequest.findUnique({ where: { id } });
    if (!request)
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, quoteRequest_constant_1.QuoteRequestMessages.NOT_FOUND);
    if (request.customerId)
        throw new ApiErrors_1.default(http_status_1.default.CONFLICT, quoteRequest_constant_1.QuoteRequestMessages.ALREADY_CUSTOMER);
    return prisma_1.default.$transaction(async (tx) => {
        let customer;
        let created = false;
        if (payload?.customerId) {
            customer = await tx.customer.findUnique({
                where: { id: payload.customerId },
                select: { id: true, customerNumber: true, name: true },
            });
            if (!customer)
                throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, quoteRequest_constant_1.QuoteRequestMessages.CUSTOMER_NOT_FOUND);
        }
        else {
            const customerNumber = await nextCustomerNumber(tx);
            customer = await tx.customer.create({
                data: {
                    customerNumber,
                    name: request.name,
                    companyName: request.companyName,
                    phone: request.phone,
                    email: request.email,
                    city: request.origin,
                    notes: `Créé depuis la demande de cotation ${request.quoteNumber}`,
                },
                select: { id: true, customerNumber: true, name: true },
            });
            created = true;
            await tx.auditLog.create({
                data: {
                    userId: actor.id,
                    action: "CREATE",
                    entity: "Customer",
                    entityId: customer.id,
                    newData: {
                        customerNumber: customer.customerNumber,
                        name: customer.name,
                        fromQuote: request.quoteNumber,
                    },
                },
            });
        }
        const updated = await tx.quoteRequest.update({
            where: { id },
            data: {
                customerId: customer.id,
                ...(request.assignedToId ? {} : { assignedToId: actor.id }),
                ...(request.status === client_1.QuoteStatus.NEW && {
                    status: client_1.QuoteStatus.CONTACTED,
                    contactedAt: new Date(),
                }),
            },
            include: listInclude,
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE",
                entity: "QuoteRequest",
                entityId: id,
                oldData: { customerId: null },
                newData: {
                    customerId: customer.id,
                    customerNumber: customer.customerNumber,
                },
            },
        });
        return { created, customer, quoteRequest: updated };
    });
};
// ===============================
// MANAGERS: delete (spam, test entries)
// ===============================
const remove = async (id, actor) => {
    const request = await prisma_1.default.quoteRequest.findUnique({ where: { id } });
    if (!request)
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, quoteRequest_constant_1.QuoteRequestMessages.NOT_FOUND);
    return prisma_1.default.$transaction(async (tx) => {
        await tx.quoteRequest.delete({ where: { id } });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DELETE",
                entity: "QuoteRequest",
                entityId: id,
                oldData: {
                    quoteNumber: request.quoteNumber,
                    name: request.name,
                    phone: request.phone,
                    status: request.status,
                },
            },
        });
        return { id };
    });
};
exports.QuoteRequestServices = {
    create,
    getAll,
    getStats,
    getById,
    update,
    convertToCustomer,
    remove,
};
