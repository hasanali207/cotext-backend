"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reversePaymentSchema = exports.updatePaymentSchema = exports.paymentIdParamSchema = exports.getAllPaymentsSchema = exports.createPaymentSchema = void 0;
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
const methodSchema = zod_1.z.enum(client_1.PaymentMethod, {
    error: "method must be CASH, BANK_TRANSFER, MOBILE_MONEY, CARD, CHEQUE or ONLINE_GATEWAY",
});
const statusSchema = zod_1.z.enum(client_1.PaymentStatus, {
    error: "status must be COMPLETED or REVERSED",
});
const optionalText = (max = 255) => zod_1.z.string().trim().max(max).optional();
// ===============================
// CREATE (record a payment on an invoice)
// ===============================
exports.createPaymentSchema = zod_1.z.object({
    body: zod_1.z.object({
        invoiceId: stringField("Invoice").trim().min(1, "Invoice is required"),
        method: methodSchema,
        // Decimal(14,2): send a number
        amount: zod_1.z
            .number({ error: "Amount must be a number" })
            .min(0.01, "Amount must be greater than 0")
            .max(999999999999.99, "Amount is too large"),
        paymentDate: dateString("Payment date").optional(),
        // bank slip / mobile money transaction id / cheque number
        reference: optionalText(100),
        notes: optionalText(500),
        idempotencyKey: zod_1.z.string().trim().min(8).max(100).optional(),
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllPaymentsSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        invoiceId: zod_1.z.string().optional(),
        shipmentId: zod_1.z.string().optional(),
        method: methodSchema.optional(),
        status: statusSchema.optional(),
        from: dateString("from").optional(),
        to: dateString("to").optional(),
        page: zod_1.z.string().regex(/^\d+$/, "page must be a number").optional(),
        limit: zod_1.z.string().regex(/^\d+$/, "limit must be a number").optional(),
        sortBy: zod_1.z.string().optional(),
        sortOrder: zod_1.z
            .enum(["asc", "desc"], { error: "sortOrder must be asc or desc" })
            .optional(),
    }),
});
// ===============================
// GET BY ID (params)
// ===============================
exports.paymentIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Payment id is required"),
    }),
});
// ===============================
// UPDATE (reference and notes only)
// ===============================
exports.updatePaymentSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Payment id is required"),
    }),
    body: zod_1.z
        .object({
        reference: optionalText(100),
        notes: optionalText(500),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
// ===============================
// REVERSE (a payment recorded by mistake)
// ===============================
exports.reversePaymentSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Payment id is required"),
    }),
    body: zod_1.z.object({
        reason: stringField("Reason")
            .trim()
            .min(3, "Reason must be at least 3 characters")
            .max(255, "Reason must be at most 255 characters"),
    }),
});
