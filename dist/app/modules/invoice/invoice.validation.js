"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelInvoiceSchema = exports.updateInvoiceSchema = exports.invoiceIdParamSchema = exports.getAllInvoicesSchema = exports.createInvoiceSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const dateString = (label) => zod_1.z
    .string({ error: `${label} must be a date` })
    .refine((value) => !Number.isNaN(Date.parse(value)), {
    error: `${label} must be a valid date`,
});
// Money columns are Decimal(14,2): send numbers, not strings
const money = (label) => zod_1.z
    .number({ error: `${label} must be a number` })
    .min(0, `${label} cannot be negative`)
    .max(999999999999.99, `${label} is too large`);
const invoiceStatusSchema = zod_1.z.enum(client_1.InvoiceStatus, {
    error: "status must be DRAFT, ISSUED, PARTIALLY_PAID, PAID or CANCELLED",
});
const itemSchema = zod_1.z.object({
    type: zod_1.z.enum(client_1.ChargeType, {
        error: "type must be FREIGHT, HANDLING, PACKAGING, INSURANCE or OTHER",
    }),
    description: stringField("Item description")
        .trim()
        .min(2, "Item description must be at least 2 characters")
        .max(255, "Item description must be at most 255 characters"),
    quantity: zod_1.z
        .number({ error: "Quantity must be a number" })
        .int("Quantity must be a whole number")
        .min(1, "Quantity must be at least 1")
        .max(100000, "Quantity is too large"),
    unitPrice: money("Unit price"),
});
const items = zod_1.z.array(itemSchema).min(1, "Add at least one item").max(100, "At most 100 items");
// ===============================
// CREATE (from the shipment's charges, or from the items sent)
// ===============================
exports.createInvoiceSchema = zod_1.z.object({
    body: zod_1.z.object({
        shipmentId: stringField("Shipment").trim().min(1, "Shipment is required"),
        // sender or receiver of the shipment (empty = the sender)
        customerId: zod_1.z.string().trim().min(1).optional(),
        items: items.optional(),
        discount: money("Discount").optional(),
        tax: money("Tax").optional(),
        dueDate: dateString("Due date").optional(),
        notes: zod_1.z.string().trim().max(500).optional(),
        // true = issue right away, otherwise it is saved as a DRAFT
        issue: zod_1.z.boolean({ error: "issue must be true or false" }).optional(),
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllInvoicesSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        status: invoiceStatusSchema.optional(),
        customerId: zod_1.z.string().optional(),
        shipmentId: zod_1.z.string().optional(),
        from: dateString("from").optional(),
        to: dateString("to").optional(),
        overdue: zod_1.z
            .enum(["true", "false"], { error: "overdue must be true or false" })
            .optional(),
        page: zod_1.z.string().regex(/^\d+$/, "page must be a number").optional(),
        limit: zod_1.z.string().regex(/^\d+$/, "limit must be a number").optional(),
        sortBy: zod_1.z.string().optional(),
        sortOrder: zod_1.z
            .enum(["asc", "desc"], { error: "sortOrder must be asc or desc" })
            .optional(),
    }),
});
// ===============================
// GET BY ID / ISSUE / DELETE (params)
// ===============================
exports.invoiceIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Invoice id is required"),
    }),
});
// ===============================
// UPDATE (draft only). Sending `items` replaces all items.
// ===============================
exports.updateInvoiceSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Invoice id is required"),
    }),
    body: zod_1.z
        .object({
        items: items.optional(),
        discount: money("Discount").optional(),
        tax: money("Tax").optional(),
        // null clears the due date
        dueDate: dateString("Due date").nullable().optional(),
        notes: zod_1.z.string().trim().max(500).optional(),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
// ===============================
// CANCEL
// ===============================
exports.cancelInvoiceSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Invoice id is required"),
    }),
    body: zod_1.z.object({
        reason: stringField("Reason")
            .trim()
            .min(3, "Reason must be at least 3 characters")
            .max(255, "Reason must be at most 255 characters"),
    }),
});
