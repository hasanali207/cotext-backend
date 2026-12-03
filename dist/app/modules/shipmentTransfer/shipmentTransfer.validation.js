"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelTransferSchema = exports.receiveTransferSchema = exports.updateTransferSchema = exports.transferIdParamSchema = exports.getAllTransfersSchema = exports.createTransferSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const optionalText = (max = 255) => zod_1.z.string().trim().max(max).optional();
const dateString = (label) => zod_1.z
    .string({ error: `${label} must be a date` })
    .refine((value) => !Number.isNaN(Date.parse(value)), {
    error: `${label} must be a valid date`,
});
const transferStatusSchema = zod_1.z.enum(client_1.TransferStatus, {
    error: "status must be DISPATCHED, RECEIVED or CANCELLED",
});
// ===============================
// CREATE (dispatch)
// ===============================
exports.createTransferSchema = zod_1.z.object({
    body: zod_1.z.object({
        shipmentId: stringField("Shipment").trim().min(1, "Shipment is required"),
        // empty = the branch that currently holds the shipment
        fromBranchId: zod_1.z.string().trim().min(1).optional(),
        toBranchId: stringField("Destination branch").trim().min(1, "Destination branch is required"),
        // vehicle / flight / vessel / manifest number
        reference: optionalText(100),
        notes: optionalText(500),
        dispatchedAt: dateString("Dispatch time").optional(),
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllTransfersSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        shipmentId: zod_1.z.string().optional(),
        fromBranchId: zod_1.z.string().optional(),
        toBranchId: zod_1.z.string().optional(),
        status: transferStatusSchema.optional(),
        // for branch staff: incoming = coming to my branch, outgoing = leaving my branch
        direction: zod_1.z
            .enum(["incoming", "outgoing"], { error: "direction must be incoming or outgoing" })
            .optional(),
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
// GET BY ID / DELETE (params)
// ===============================
exports.transferIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Transfer id is required"),
    }),
});
// ===============================
// UPDATE (reference and notes while on the way)
// ===============================
exports.updateTransferSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Transfer id is required"),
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
// RECEIVE
// ===============================
exports.receiveTransferSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Transfer id is required"),
    }),
    body: zod_1.z.object({
        notes: optionalText(500),
        receivedAt: dateString("Received time").optional(),
    }),
});
// ===============================
// CANCEL
// ===============================
exports.cancelTransferSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Transfer id is required"),
    }),
    body: zod_1.z.object({
        reason: stringField("Reason")
            .trim()
            .min(3, "Reason must be at least 3 characters")
            .max(255, "Reason must be at most 255 characters"),
    }),
});
