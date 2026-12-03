"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const invoice_constant_1 = require("../invoice/invoice.constant");
const shipment_helpers_1 = require("../shipment/shipment.helpers");
const payment_constant_1 = require("./payment.constant");
// ===============================
// SHARED SELECTS
// ===============================
const listInclude = {
    invoice: {
        select: {
            id: true,
            invoiceNumber: true,
            status: true,
            total: true,
            paidAmount: true,
            currency: true,
            customer: { select: { id: true, name: true } },
        },
    },
    shipment: { select: { id: true, trackingNumber: true } },
    receivedBy: { select: { id: true, name: true } },
};
// ===============================
// SMALL HELPERS
// ===============================
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
// PAY-000001 (prefix comes from CompanySetting.paymentPrefix, default PAY)
const generatePaymentNumber = async (tx) => {
    const sequence = await tx.sequence.upsert({
        where: { key: payment_constant_1.PAYMENT_SEQUENCE_KEY },
        update: { lastValue: { increment: 1 } },
        create: { key: payment_constant_1.PAYMENT_SEQUENCE_KEY, lastValue: 1 },
    });
    const setting = await tx.companySetting.findUnique({
        where: { id: "default" },
        select: { paymentPrefix: true },
    });
    return `${setting?.paymentPrefix || "PAY"}-${String(sequence.lastValue).padStart(6, "0")}`;
};
// Two cashiers paying the same invoice at once must not overpay it: lock the row
const lockInvoice = async (tx, invoiceId) => {
    await tx.$queryRaw `SELECT "id" FROM "Invoice" WHERE "id" = ${invoiceId} FOR UPDATE`;
};
const findAccessiblePayment = async (tx, id, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const payment = await tx.payment.findFirst({
        where: { AND: [{ id }, { shipment: scope }] },
    });
    if (!payment) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, payment_constant_1.PaymentMessages.NOT_FOUND);
    }
    return payment;
};
// ===============================
// CREATE (record a payment)
// invoice -> PAID when fully paid, otherwise PARTIALLY_PAID
// ===============================
const createPayment = async (payload, actor) => {
    // same key twice (double click / retry) returns the first payment
    if (payload.idempotencyKey) {
        const existing = await prisma_1.default.payment.findUnique({
            where: { idempotencyKey: payload.idempotencyKey },
            include: listInclude,
        });
        if (existing)
            return existing;
    }
    const paymentDate = payload.paymentDate ? new Date(payload.paymentDate) : new Date();
    if (paymentDate.getTime() > Date.now() + 5 * 60 * 1000) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, payment_constant_1.PaymentMessages.FUTURE_DATE);
    }
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    return prisma_1.default.$transaction(async (tx) => {
        const visible = await tx.invoice.findFirst({
            where: { AND: [{ id: payload.invoiceId }, { shipment: scope }] },
            select: { id: true },
        });
        if (!visible) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, payment_constant_1.PaymentMessages.INVOICE_NOT_FOUND);
        }
        await lockInvoice(tx, visible.id);
        // read after the lock so the balance is current
        const invoice = await tx.invoice.findUniqueOrThrow({ where: { id: visible.id } });
        if (!invoice_constant_1.UNPAID_INVOICE_STATUSES.includes(invoice.status)) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, payment_constant_1.PaymentMessages.INVOICE_NOT_PAYABLE);
        }
        const amount = new client_1.Prisma.Decimal(payload.amount).toDecimalPlaces(2);
        const balance = invoice.total.minus(invoice.paidAmount);
        if (amount.gt(balance)) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, `${payment_constant_1.PaymentMessages.OVERPAY} (balance: ${balance.toFixed(2)})`);
        }
        const payment = await tx.payment.create({
            data: {
                idempotencyKey: payload.idempotencyKey ?? null,
                paymentNumber: await generatePaymentNumber(tx),
                invoiceId: invoice.id,
                shipmentId: invoice.shipmentId,
                type: client_1.PaymentType.PAYMENT,
                method: payload.method,
                status: client_1.PaymentStatus.COMPLETED,
                amount,
                paymentDate,
                reference: toNullable(payload.reference),
                notes: toNullable(payload.notes),
                receivedById: actor.id,
            },
        });
        const paidAmount = invoice.paidAmount.plus(amount);
        await tx.invoice.update({
            where: { id: invoice.id },
            data: {
                paidAmount,
                status: paidAmount.gte(invoice.total) ? client_1.InvoiceStatus.PAID : client_1.InvoiceStatus.PARTIALLY_PAID,
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CREATE",
                entity: "Payment",
                entityId: payment.id,
                newData: {
                    paymentNumber: payment.paymentNumber,
                    invoiceId: invoice.id,
                    invoiceNumber: invoice.invoiceNumber,
                    method: payment.method,
                    amount: amount.toString(),
                },
            },
        });
        return tx.payment.findUniqueOrThrow({ where: { id: payment.id }, include: listInclude });
    });
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllPayments = async (params, options, actor) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, invoiceId, shipmentId, method, status, from, to } = params;
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const conditions = [{ shipment: scope }];
    if (searchTerm) {
        const contains = { contains: searchTerm, mode: "insensitive" };
        conditions.push({
            OR: [
                { paymentNumber: contains },
                { reference: contains },
                { invoice: { invoiceNumber: contains } },
                { shipment: { trackingNumber: contains } },
                { invoice: { customer: { name: contains } } },
            ],
        });
    }
    conditions.push({
        ...(invoiceId && { invoiceId }),
        ...(shipmentId && { shipmentId }),
        ...(method && { method }),
        ...(status && { status }),
        ...((from || to) && {
            paymentDate: {
                ...(from && { gte: new Date(from) }),
                ...(to && { lte: new Date(to) }),
            },
        }),
    });
    const where = { AND: conditions };
    const orderBy = sortBy && sortOrder && payment_constant_1.PAYMENT_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { paymentDate: "desc" };
    const [data, total, sum] = await Promise.all([
        prisma_1.default.payment.findMany({ where, skip, take: limit, orderBy, include: listInclude }),
        prisma_1.default.payment.count({ where }),
        // money actually received: reversed payments are not counted
        prisma_1.default.payment.aggregate({
            where: { AND: [where, { status: client_1.PaymentStatus.COMPLETED }] },
            _sum: { amount: true },
        }),
    ]);
    return {
        meta: { page, limit, total },
        totalReceived: sum._sum.amount ?? new client_1.Prisma.Decimal(0),
        data,
    };
};
// ===============================
// GET BY ID
// ===============================
const getPaymentById = async (id, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const payment = await prisma_1.default.payment.findFirst({
        where: { AND: [{ id }, { shipment: scope }] },
        include: listInclude,
    });
    if (!payment) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, payment_constant_1.PaymentMessages.NOT_FOUND);
    }
    return payment;
};
// ===============================
// UPDATE (reference and notes only)
// ===============================
const updatePayment = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessiblePayment(tx, id, actor);
        const data = {};
        for (const key of payment_constant_1.PAYMENT_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            data[key] =
                typeof value === "string" && payment_constant_1.PAYMENT_NULLABLE_FIELDS.includes(key)
                    ? toNullable(value)
                    : value;
        }
        const updated = await tx.payment.update({
            where: { id },
            data: data,
            include: listInclude,
        });
        // Audit only the fields that were sent
        const oldData = {};
        for (const key of Object.keys(data)) {
            oldData[key] = old[key];
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE",
                entity: "Payment",
                entityId: id,
                oldData: oldData,
                newData: data,
            },
        });
        return updated;
    });
};
// ===============================
// REVERSE (recorded by mistake). Payments are never deleted:
// the payment is marked REVERSED and the invoice balance is restored.
// ===============================
const reversePayment = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessiblePayment(tx, id, actor);
        await lockInvoice(tx, old.invoiceId);
        // read after the lock
        const payment = await tx.payment.findUniqueOrThrow({ where: { id } });
        if (payment.status !== client_1.PaymentStatus.COMPLETED || payment.type !== client_1.PaymentType.PAYMENT) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, payment_constant_1.PaymentMessages.ONLY_COMPLETED_REVERSE);
        }
        const invoice = await tx.invoice.findUniqueOrThrow({ where: { id: payment.invoiceId } });
        const reason = payload.reason.trim();
        const paidAmount = invoice.paidAmount.minus(payment.amount);
        await tx.payment.update({
            where: { id },
            data: {
                status: client_1.PaymentStatus.REVERSED,
                notes: [payment.notes, `Reversed: ${reason}`].filter(Boolean).join(" | "),
            },
        });
        await tx.invoice.update({
            where: { id: invoice.id },
            data: {
                paidAmount: paidAmount.lt(0) ? new client_1.Prisma.Decimal(0) : paidAmount,
                status: paidAmount.gt(0) ? client_1.InvoiceStatus.PARTIALLY_PAID : client_1.InvoiceStatus.ISSUED,
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "REVERSE",
                entity: "Payment",
                entityId: id,
                oldData: { status: payment.status, amount: payment.amount.toString() },
                newData: { status: client_1.PaymentStatus.REVERSED, invoiceId: invoice.id },
                reason,
            },
        });
        return tx.payment.findUniqueOrThrow({ where: { id }, include: listInclude });
    });
};
exports.PaymentServices = {
    createPayment,
    getAllPayments,
    getPaymentById,
    updatePayment,
    reversePayment,
};
