"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountRequestServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const sendEmail_1 = require("../../../helpers/sendEmail");
const verifyTurnstile_1 = require("../../../helpers/verifyTurnstile");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const auth_service_1 = require("../Auth/auth.service");
const accountRequest_constant_1 = require("./accountRequest.constant");
const FRONTEND_URL = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
const DAY_MS = 24 * 60 * 60 * 1000;
// "+237 696 65 81 57" -> "+237696658157" (international numbers, any country)
const formatPhone = (value) => {
    const trimmed = value.trim();
    return `${trimmed.startsWith("+") ? "+" : ""}${trimmed.replace(/\D/g, "")}`;
};
const companyInfo = async () => {
    const setting = await prisma_1.default.companySetting.findUnique({
        where: { id: "default" },
        select: { companyName: true, email: true },
    });
    return {
        name: setting?.companyName || "Our company",
        email: setting?.email || null,
    };
};
// ---------------------------------------------------------------------
// Customer number
// IMPORTANT: this must hand out numbers the same way as the customer module.
// Best: delete this function and import the customer module's own generator here.
// Otherwise make sure CUSTOMER_SEQUENCE_KEY is the key that module uses.
// ---------------------------------------------------------------------
const nextCustomerNumber = async (tx) => {
    const setting = await tx.companySetting.findUnique({
        where: { id: "default" },
        select: { customerPrefix: true },
    });
    const prefix = setting?.customerPrefix || "CUS";
    // skip numbers that are already taken, so a mismatch can never break an approval
    for (let attempt = 0; attempt < 50; attempt += 1) {
        const sequence = await tx.sequence.upsert({
            where: { key: accountRequest_constant_1.CUSTOMER_SEQUENCE_KEY },
            update: { lastValue: { increment: 1 } },
            create: { key: accountRequest_constant_1.CUSTOMER_SEQUENCE_KEY, lastValue: 1 },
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
// Active customers that look like the applicant (same email, or same phone digits)
const findMatchingCustomers = async (email, phone) => {
    const digits = phone.replace(/\D/g, "");
    return prisma_1.default.customer.findMany({
        where: {
            isActive: true,
            OR: [
                { email: { equals: email, mode: "insensitive" } },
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
            userId: true,
            _count: { select: { sentShipments: true, receivedShipments: true } },
        },
        take: 10,
    });
};
const create = async (payload, ip) => {
    await (0, verifyTurnstile_1.verifyTurnstile)(payload.turnstileToken, ip);
    const email = payload.email.trim().toLowerCase();
    const done = { message: accountRequest_constant_1.AccountRequestMessages.SUBMITTED };
    // same email already waiting: nothing new to do
    const pending = await prisma_1.default.accountRequest.findFirst({
        where: { email, status: client_1.AccountRequestStatus.PENDING },
        select: { id: true },
    });
    if (pending)
        return done;
    // simple flood guard (put a real rate limiter on the route too)
    if (ip) {
        const recent = await prisma_1.default.accountRequest.count({
            where: {
                ipAddress: ip,
                createdAt: { gte: new Date(Date.now() - DAY_MS) },
            },
        });
        if (recent >= accountRequest_constant_1.MAX_REQUESTS_PER_IP_PER_DAY)
            return done;
    }
    const request = await prisma_1.default.accountRequest.create({
        data: {
            businessName: payload.businessName.trim(),
            contactName: payload.contactName.trim(),
            email,
            phone: formatPhone(payload.phone),
            street: payload.street.trim(),
            city: payload.city.trim(),
            state: [payload.state?.trim(), payload.country?.trim()]
                .filter(Boolean)
                .join(", "),
            zip: payload.zip?.trim() || "",
            monthlyVolume: payload.monthlyVolume || null,
            notes: payload.notes?.trim() || null,
            ipAddress: ip || null,
        },
    });
    // emails are best effort: the request is saved either way
    const company = await companyInfo();
    const mails = [
        (0, sendEmail_1.sendEmail)({
            to: request.email,
            subject: `We received your ${company.name} account request`,
            text: `Hi ${request.contactName},\n\nThanks for your interest in ${company.name}. ` +
                `We will review your request for ${request.businessName} within 1 business day. ` +
                `Once approved, you will get an email to set your password.\n\n${company.name}`,
            html: `<p>Hi ${(0, sendEmail_1.escapeHtml)(request.contactName)},</p>` +
                `<p>Thanks for your interest in ${(0, sendEmail_1.escapeHtml)(company.name)}. We will review your request for ` +
                `<strong>${(0, sendEmail_1.escapeHtml)(request.businessName)}</strong> within 1 business day.</p>` +
                `<p>Once approved, you will get an email to set your password.</p>`,
        }),
    ];
    if (company.email) {
        const link = `${FRONTEND_URL}/dashboard/account-requests?id=${request.id}`;
        mails.push((0, sendEmail_1.sendEmail)({
            to: company.email,
            subject: `New business account request: ${request.businessName}`,
            text: `${request.businessName} (${request.contactName}, ${request.email}, ${request.phone}) ` +
                `asked for an account.\nMonthly shipments: ${request.monthlyVolume || "not given"}\n\nReview: ${link}`,
            html: `<p><strong>${(0, sendEmail_1.escapeHtml)(request.businessName)}</strong> asked for a business account.</p>` +
                `<p>${(0, sendEmail_1.escapeHtml)(request.contactName)} · ${(0, sendEmail_1.escapeHtml)(request.email)} · ${(0, sendEmail_1.escapeHtml)(request.phone)}<br>` +
                `${(0, sendEmail_1.escapeHtml)([request.city, request.state, request.zip].filter(Boolean).join(", "))}<br>` +
                `Monthly shipments: ${(0, sendEmail_1.escapeHtml)(request.monthlyVolume || "not given")}</p>` +
                `<p><a href="${link}">Review the request</a></p>`,
        }));
    }
    const results = await Promise.allSettled(mails);
    for (const result of results) {
        if (result.status === "rejected")
            console.error("[accountRequest] email failed", result.reason);
    }
    return done;
};
// ===============================
// STAFF: list / view
// ===============================
const getAll = async (params, options) => {
    const { page, limit, skip } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const status = params.status || client_1.AccountRequestStatus.PENDING;
    const term = params.searchTerm?.trim();
    const search = term
        ? {
            OR: [
                { businessName: { contains: term, mode: "insensitive" } },
                { contactName: { contains: term, mode: "insensitive" } },
                { email: { contains: term, mode: "insensitive" } },
                { phone: { contains: term } },
                { city: { contains: term, mode: "insensitive" } },
            ],
        }
        : {};
    const where = { AND: [{ status }, search] };
    const [data, total, counts] = await Promise.all([
        prisma_1.default.accountRequest.findMany({
            where,
            skip,
            take: limit,
            // pending: oldest first (first come, first served); reviewed: newest first
            orderBy: {
                createdAt: status === client_1.AccountRequestStatus.PENDING ? "asc" : "desc",
            },
            include: {
                customer: { select: { id: true, customerNumber: true, name: true } },
                reviewedBy: { select: { id: true, name: true } },
            },
        }),
        prisma_1.default.accountRequest.count({ where }),
        prisma_1.default.accountRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    ]);
    const countOf = (value) => counts.find((item) => item.status === value)?._count._all ?? 0;
    return {
        meta: {
            page,
            limit,
            total,
            counts: {
                PENDING: countOf(client_1.AccountRequestStatus.PENDING),
                APPROVED: countOf(client_1.AccountRequestStatus.APPROVED),
                REJECTED: countOf(client_1.AccountRequestStatus.REJECTED),
            },
        },
        data,
    };
};
const getById = async (id) => {
    const request = await prisma_1.default.accountRequest.findUnique({
        where: { id },
        include: {
            customer: {
                select: {
                    id: true,
                    customerNumber: true,
                    name: true,
                    companyName: true,
                },
            },
            reviewedBy: { select: { id: true, name: true } },
        },
    });
    if (!request)
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, accountRequest_constant_1.AccountRequestMessages.NOT_FOUND);
    // only useful while it is still waiting
    const matchingCustomers = request.status === client_1.AccountRequestStatus.PENDING
        ? await findMatchingCustomers(request.email, request.phone)
        : [];
    return { ...request, matchingCustomers };
};
// ===============================
// STAFF: approve
// Links the request to an existing customer (chosen, or the one with the same email)
// or creates a new one, then emails the portal invite.
// ===============================
const approve = async (id, actor, body) => {
    const request = await prisma_1.default.accountRequest.findUnique({ where: { id } });
    if (!request)
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, accountRequest_constant_1.AccountRequestMessages.NOT_FOUND);
    if (request.status !== client_1.AccountRequestStatus.PENDING) {
        throw new ApiErrors_1.default(http_status_1.default.CONFLICT, accountRequest_constant_1.AccountRequestMessages.NOT_PENDING);
    }
    // which existing customer, if any
    let linkId = null;
    if (body?.customerId) {
        const chosen = await prisma_1.default.customer.findUnique({
            where: { id: body.customerId },
            select: { id: true, isActive: true, email: true },
        });
        if (!chosen)
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, "Customer not found");
        if (!chosen.isActive)
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "This customer is inactive");
        if (chosen.email && chosen.email.trim().toLowerCase() !== request.email) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, accountRequest_constant_1.AccountRequestMessages.CUSTOMER_EMAIL_DIFFERS);
        }
        linkId = chosen.id;
    }
    else {
        const sameEmail = await prisma_1.default.customer.findMany({
            where: {
                isActive: true,
                email: { equals: request.email, mode: "insensitive" },
            },
            select: { id: true },
            take: 2,
        });
        if (sameEmail.length > 1) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, accountRequest_constant_1.AccountRequestMessages.SEVERAL_CUSTOMERS);
        }
        linkId = sameEmail[0]?.id ?? null;
    }
    const address = [request.street, request.city, request.state, request.zip]
        .filter(Boolean)
        .join(", ");
    const customer = await prisma_1.default.$transaction(async (tx) => {
        // stop two staff approving the same request at once
        const claimed = await tx.accountRequest.updateMany({
            where: { id, status: client_1.AccountRequestStatus.PENDING },
            data: {
                status: client_1.AccountRequestStatus.APPROVED,
                reviewedById: actor.id,
                reviewedAt: new Date(),
            },
        });
        if (claimed.count === 0)
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, accountRequest_constant_1.AccountRequestMessages.NOT_PENDING);
        const result = linkId
            ? await tx.customer.update({
                where: { id: linkId },
                data: { email: request.email, isFrequent: true },
                select: { id: true, customerNumber: true, name: true },
            })
            : await tx.customer.create({
                data: {
                    customerNumber: await nextCustomerNumber(tx),
                    name: request.contactName,
                    companyName: request.businessName,
                    email: request.email,
                    phone: request.phone,
                    country: "United States",
                    city: request.city,
                    address,
                    isFrequent: true,
                    notes: request.notes
                        ? `From account request: ${request.notes}`
                        : "From account request",
                },
                select: { id: true, customerNumber: true, name: true },
            });
        await tx.accountRequest.update({
            where: { id },
            data: { customerId: result.id },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "APPROVE",
                entity: "AccountRequest",
                entityId: id,
                newData: { customerId: result.id, linkedExisting: Boolean(linkId) },
            },
        });
        return result;
    });
    // the approval stands even if the invite cannot be sent; staff can resend it from the customer
    let invite = null;
    let inviteError = null;
    try {
        const sent = await auth_service_1.AuthServices.inviteCustomer(customer.id, actor.id);
        invite = { status: sent.status, email: sent.email };
    }
    catch (error) {
        inviteError =
            error.message || "The invite email could not be sent";
    }
    return { customer, linkedExisting: Boolean(linkId), invite, inviteError };
};
// ===============================
// STAFF: reject
// ===============================
const reject = async (id, actor, body) => {
    const request = await prisma_1.default.accountRequest.findUnique({ where: { id } });
    if (!request)
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, accountRequest_constant_1.AccountRequestMessages.NOT_FOUND);
    const updated = await prisma_1.default.$transaction(async (tx) => {
        const claimed = await tx.accountRequest.updateMany({
            where: { id, status: client_1.AccountRequestStatus.PENDING },
            data: {
                status: client_1.AccountRequestStatus.REJECTED,
                rejectReason: body.reason?.trim() || null,
                reviewedById: actor.id,
                reviewedAt: new Date(),
            },
        });
        if (claimed.count === 0)
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, accountRequest_constant_1.AccountRequestMessages.NOT_PENDING);
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "REJECT",
                entity: "AccountRequest",
                entityId: id,
                reason: body.reason?.trim() || null,
            },
        });
        return tx.accountRequest.findUnique({ where: { id } });
    });
    // the reason is internal; the applicant only gets a polite note
    if (body.notify) {
        const company = await companyInfo();
        try {
            await (0, sendEmail_1.sendEmail)({
                to: request.email,
                subject: `Your ${company.name} account request`,
                text: `Hi ${request.contactName},\n\nThank you for your interest in ${company.name}. ` +
                    `We are not able to open a business account for ${request.businessName} at this time.` +
                    (company.email ? `\n\nQuestions? Reply to ${company.email}.` : "") +
                    `\n\n${company.name}`,
                html: `<p>Hi ${(0, sendEmail_1.escapeHtml)(request.contactName)},</p>` +
                    `<p>Thank you for your interest in ${(0, sendEmail_1.escapeHtml)(company.name)}. We are not able to open a business ` +
                    `account for <strong>${(0, sendEmail_1.escapeHtml)(request.businessName)}</strong> at this time.</p>` +
                    (company.email
                        ? `<p>Questions? Write to ${(0, sendEmail_1.escapeHtml)(company.email)}.</p>`
                        : ""),
            });
        }
        catch (error) {
            console.error("[accountRequest] reject email failed", error);
        }
    }
    return updated;
};
exports.AccountRequestServices = {
    create,
    getAll,
    getById,
    approve,
    reject,
};
