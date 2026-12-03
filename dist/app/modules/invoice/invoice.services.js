"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const shipment_helpers_1 = require("../shipment/shipment.helpers");
const invoice_constant_1 = require("./invoice.constant");
// ===============================
// SHARED SELECTS
// ===============================
const shipmentRef = {
    select: { id: true, trackingNumber: true, status: true, recordStatus: true, currency: true },
};
const customerRef = {
    select: { id: true, customerNumber: true, name: true, phone: true, email: true, address: true },
};
const listInclude = {
    shipment: shipmentRef,
    customer: customerRef,
};
const detailInclude = {
    shipment: shipmentRef,
    customer: customerRef,
    createdBy: { select: { id: true, name: true } },
    items: { orderBy: { id: "asc" } },
    payments: {
        orderBy: { paymentDate: "desc" },
        include: { receivedBy: { select: { id: true, name: true } } },
    },
};
// ===============================
// SMALL HELPERS
// ===============================
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
// What is still to pay on an invoice
const withBalance = (invoice) => ({
    ...invoice,
    balance: invoice.total.minus(invoice.paidAmount),
});
const buildItemRows = (items) => items.map((item) => ({
    type: item.type,
    description: item.description.trim(),
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    amount: new client_1.Prisma.Decimal(item.unitPrice).mul(item.quantity).toDecimalPlaces(2),
}));
// total = subtotal - discount + tax
const computeTotals = (rows, discountValue, taxValue) => {
    const subtotal = rows.reduce((sum, row) => sum.plus(row.amount), new client_1.Prisma.Decimal(0));
    const discount = new client_1.Prisma.Decimal(discountValue);
    const tax = new client_1.Prisma.Decimal(taxValue);
    if (discount.gt(subtotal)) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, invoice_constant_1.InvoiceMessages.DISCOUNT_TOO_HIGH);
    }
    return { subtotal, discount, tax, total: subtotal.minus(discount).plus(tax) };
};
// INV-000001 (prefix comes from CompanySetting.invoicePrefix, default INV)
const generateInvoiceNumber = async (tx) => {
    const sequence = await tx.sequence.upsert({
        where: { key: invoice_constant_1.INVOICE_SEQUENCE_KEY },
        update: { lastValue: { increment: 1 } },
        create: { key: invoice_constant_1.INVOICE_SEQUENCE_KEY, lastValue: 1 },
    });
    const setting = await tx.companySetting.findUnique({
        where: { id: "default" },
        select: { invoicePrefix: true },
    });
    return `${setting?.invoicePrefix || "INV"}-${String(sequence.lastValue).padStart(6, "0")}`;
};
const findAccessibleInvoice = async (tx, id, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const invoice = await tx.invoice.findFirst({
        where: { AND: [{ id }, { shipment: scope }] },
        include: { items: true },
    });
    if (!invoice) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, invoice_constant_1.InvoiceMessages.NOT_FOUND);
    }
    return invoice;
};
// ===============================
// CREATE
// Items come from the shipment's charges unless `items` is sent.
// One live (non-cancelled) invoice per shipment.
// ===============================
const createInvoice = async (payload, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    return prisma_1.default.$transaction(async (tx) => {
        const shipment = await tx.shipment.findFirst({
            where: { AND: [{ id: payload.shipmentId }, scope] },
            select: {
                id: true,
                trackingNumber: true,
                recordStatus: true,
                senderId: true,
                receiverId: true,
                currency: true,
                charges: { orderBy: { createdAt: "asc" } },
            },
        });
        if (!shipment) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, invoice_constant_1.InvoiceMessages.SHIPMENT_NOT_FOUND);
        }
        if (shipment.recordStatus === client_1.ShipmentRecordStatus.CANCELLED) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, invoice_constant_1.InvoiceMessages.SHIPMENT_CANCELLED);
        }
        const existing = await tx.invoice.findFirst({
            where: { shipmentId: shipment.id, status: { not: client_1.InvoiceStatus.CANCELLED } },
            select: { id: true },
        });
        if (existing) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, invoice_constant_1.InvoiceMessages.ALREADY_INVOICED);
        }
        const customerId = payload.customerId ?? shipment.senderId;
        if (customerId !== shipment.senderId && customerId !== shipment.receiverId) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, invoice_constant_1.InvoiceMessages.CUSTOMER_NOT_PARTY);
        }
        const customer = await tx.customer.findUnique({ where: { id: customerId }, select: { id: true } });
        if (!customer) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, invoice_constant_1.InvoiceMessages.CUSTOMER_NOT_FOUND);
        }
        // snapshot of what is billed: later charge changes do not alter the invoice
        const sourceItems = payload.items
            ? payload.items
            : shipment.charges.map((charge) => ({
                type: charge.type,
                description: charge.description?.trim() || charge.type,
                quantity: 1,
                unitPrice: charge.amount,
            }));
        if (sourceItems.length === 0) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, invoice_constant_1.InvoiceMessages.NO_ITEMS);
        }
        const rows = buildItemRows(sourceItems);
        const totals = computeTotals(rows, payload.discount ?? 0, payload.tax ?? 0);
        const issueNow = payload.issue === true;
        const invoice = await tx.invoice.create({
            data: {
                invoiceNumber: await generateInvoiceNumber(tx),
                shipmentId: shipment.id,
                customerId: customer.id,
                status: issueNow ? client_1.InvoiceStatus.ISSUED : client_1.InvoiceStatus.DRAFT,
                currency: shipment.currency,
                subtotal: totals.subtotal,
                discount: totals.discount,
                tax: totals.tax,
                total: totals.total,
                dueDate: payload.dueDate ? new Date(payload.dueDate) : null,
                notes: toNullable(payload.notes),
                createdById: actor.id,
                items: { create: rows },
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: issueNow ? "CREATE_ISSUE" : "CREATE",
                entity: "Invoice",
                entityId: invoice.id,
                newData: {
                    invoiceNumber: invoice.invoiceNumber,
                    trackingNumber: shipment.trackingNumber,
                    status: invoice.status,
                    total: invoice.total.toString(),
                },
            },
        });
        const full = await tx.invoice.findUniqueOrThrow({
            where: { id: invoice.id },
            include: detailInclude,
        });
        return withBalance(full);
    });
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllInvoices = async (params, options, actor) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, status, customerId, shipmentId, from, to, overdue } = params;
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const conditions = [{ shipment: scope }];
    if (searchTerm) {
        const contains = { contains: searchTerm, mode: "insensitive" };
        conditions.push({
            OR: [
                { invoiceNumber: contains },
                { shipment: { trackingNumber: contains } },
                { customer: { name: contains } },
                { customer: { phone: contains } },
            ],
        });
    }
    conditions.push({
        ...(status && { status }),
        ...(customerId && { customerId }),
        ...(shipmentId && { shipmentId }),
        ...((from || to) && {
            issueDate: {
                ...(from && { gte: new Date(from) }),
                ...(to && { lte: new Date(to) }),
            },
        }),
    });
    // overdue = still unpaid and the due date has passed
    if (overdue !== undefined && String(overdue) === "true") {
        conditions.push({
            dueDate: { lt: new Date() },
            status: { in: invoice_constant_1.UNPAID_INVOICE_STATUSES },
        });
    }
    const where = { AND: conditions };
    const orderBy = sortBy && sortOrder && invoice_constant_1.INVOICE_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [rows, total, sums] = await Promise.all([
        prisma_1.default.invoice.findMany({ where, skip, take: limit, orderBy, include: listInclude }),
        prisma_1.default.invoice.count({ where }),
        // totals of everything that matches (cancelled invoices are not money owed)
        prisma_1.default.invoice.aggregate({
            where: { AND: [where, { status: { not: client_1.InvoiceStatus.CANCELLED } }] },
            _sum: { total: true, paidAmount: true },
        }),
    ]);
    const billed = sums._sum.total ?? new client_1.Prisma.Decimal(0);
    const paid = sums._sum.paidAmount ?? new client_1.Prisma.Decimal(0);
    return {
        meta: { page, limit, total },
        totals: { billed, paid, outstanding: billed.minus(paid) },
        data: rows.map(withBalance),
    };
};
// ===============================
// GET BY ID
// ===============================
const getInvoiceById = async (id, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const invoice = await prisma_1.default.invoice.findFirst({
        where: { AND: [{ id }, { shipment: scope }] },
        include: detailInclude,
    });
    if (!invoice) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, invoice_constant_1.InvoiceMessages.NOT_FOUND);
    }
    return withBalance(invoice);
};
// ===============================
// UPDATE (draft only)
// ===============================
const updateInvoice = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessibleInvoice(tx, id, actor);
        if (old.status !== client_1.InvoiceStatus.DRAFT) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, invoice_constant_1.InvoiceMessages.ONLY_DRAFT_EDIT);
        }
        const data = {};
        if (payload.dueDate !== undefined) {
            data.dueDate = payload.dueDate ? new Date(payload.dueDate) : null;
        }
        if (payload.notes !== undefined) {
            data.notes = invoice_constant_1.INVOICE_NULLABLE_FIELDS.includes("notes")
                ? toNullable(payload.notes)
                : payload.notes;
        }
        // totals are always recalculated from the final items, discount and tax
        const itemsChanged = payload.items !== undefined;
        const moneyChanged = itemsChanged || payload.discount !== undefined || payload.tax !== undefined;
        if (moneyChanged) {
            const rows = itemsChanged
                ? buildItemRows(payload.items)
                : old.items.map((item) => ({ amount: item.amount }));
            const totals = computeTotals(rows, payload.discount ?? old.discount, payload.tax ?? old.tax);
            data.subtotal = totals.subtotal;
            data.discount = totals.discount;
            data.tax = totals.tax;
            data.total = totals.total;
            if (itemsChanged) {
                await tx.invoiceItem.deleteMany({ where: { invoiceId: id } });
                await tx.invoiceItem.createMany({
                    data: rows.map((row) => ({ invoiceId: id, ...row })),
                });
            }
        }
        await tx.invoice.update({ where: { id }, data });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE",
                entity: "Invoice",
                entityId: id,
                oldData: {
                    total: old.total.toString(),
                    discount: old.discount.toString(),
                    tax: old.tax.toString(),
                },
                newData: JSON.parse(JSON.stringify(data)),
            },
        });
        const full = await tx.invoice.findUniqueOrThrow({ where: { id }, include: detailInclude });
        return withBalance(full);
    });
};
// ===============================
// ISSUE (DRAFT -> ISSUED)
// ===============================
const issueInvoice = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessibleInvoice(tx, id, actor);
        if (old.status !== client_1.InvoiceStatus.DRAFT) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, invoice_constant_1.InvoiceMessages.ONLY_DRAFT_ISSUE);
        }
        if (old.items.length === 0) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, invoice_constant_1.InvoiceMessages.NO_ITEMS);
        }
        await tx.invoice.update({
            where: { id },
            data: { status: client_1.InvoiceStatus.ISSUED, issueDate: new Date() },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "ISSUE",
                entity: "Invoice",
                entityId: id,
                oldData: { status: old.status },
                newData: { status: client_1.InvoiceStatus.ISSUED },
            },
        });
        const full = await tx.invoice.findUniqueOrThrow({ where: { id }, include: detailInclude });
        return withBalance(full);
    });
};
// ===============================
// CANCEL (draft or issued, with no payments)
// ===============================
const cancelInvoice = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessibleInvoice(tx, id, actor);
        if (old.status !== client_1.InvoiceStatus.DRAFT && old.status !== client_1.InvoiceStatus.ISSUED) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, old.status === client_1.InvoiceStatus.CANCELLED
                ? invoice_constant_1.InvoiceMessages.ONLY_OPEN_CANCEL
                : invoice_constant_1.InvoiceMessages.HAS_PAYMENTS);
        }
        // reversed payments do not count, completed ones block the cancel
        const completed = await tx.payment.count({ where: { invoiceId: id, status: "COMPLETED" } });
        if (completed > 0 || old.paidAmount.gt(0)) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, invoice_constant_1.InvoiceMessages.HAS_PAYMENTS);
        }
        const reason = payload.reason.trim();
        await tx.invoice.update({
            where: { id },
            data: {
                status: client_1.InvoiceStatus.CANCELLED,
                notes: [old.notes, `Cancelled: ${reason}`].filter(Boolean).join(" | "),
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CANCEL",
                entity: "Invoice",
                entityId: id,
                oldData: { status: old.status },
                newData: { status: client_1.InvoiceStatus.CANCELLED },
                reason,
            },
        });
        const full = await tx.invoice.findUniqueOrThrow({ where: { id }, include: detailInclude });
        return withBalance(full);
    });
};
// ===============================
// DELETE (draft without payments)
// ===============================
const deleteInvoice = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessibleInvoice(tx, id, actor);
        const payments = await tx.payment.count({ where: { invoiceId: id } });
        if (old.status !== client_1.InvoiceStatus.DRAFT || payments > 0) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, invoice_constant_1.InvoiceMessages.ONLY_DRAFT_DELETE);
        }
        // items are removed with the invoice
        await tx.invoice.delete({ where: { id } });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DELETE",
                entity: "Invoice",
                entityId: id,
                oldData: {
                    invoiceNumber: old.invoiceNumber,
                    shipmentId: old.shipmentId,
                    total: old.total.toString(),
                },
            },
        });
        return { id, message: invoice_constant_1.InvoiceMessages.DELETED };
    });
};
exports.InvoiceServices = {
    createInvoice,
    getAllInvoices,
    getInvoiceById,
    updateInvoice,
    issueInvoice,
    cancelInvoice,
    deleteInvoice,
};
