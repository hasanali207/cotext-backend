"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyServicePricingSchema = exports.updateChargeSchema = exports.chargeIdParamSchema = exports.getAllChargesSchema = exports.createChargeSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const chargeTypeSchema = zod_1.z.enum(client_1.ChargeType, {
    error: "type must be FREIGHT, HANDLING, PACKAGING, INSURANCE or OTHER",
});
// Money columns are Decimal(14,2): send numbers, not strings
const amount = zod_1.z
    .number({ error: "Amount must be a number" })
    .min(0, "Amount cannot be negative")
    .max(999999999999.99, "Amount is too large");
const optionalDescription = zod_1.z.string().trim().max(255, "Description must be at most 255 characters").optional();
// ===============================
// CREATE
// ===============================
exports.createChargeSchema = zod_1.z.object({
    body: zod_1.z.object({
        shipmentId: stringField("Shipment").trim().min(1, "Shipment is required"),
        type: chargeTypeSchema,
        description: optionalDescription,
        amount,
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllChargesSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        shipmentId: zod_1.z.string().optional(),
        type: chargeTypeSchema.optional(),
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
exports.chargeIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Charge id is required"),
    }),
});
// ===============================
// UPDATE
// ===============================
exports.updateChargeSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Charge id is required"),
    }),
    body: zod_1.z
        .object({
        type: chargeTypeSchema.optional(),
        description: optionalDescription,
        amount: amount.optional(),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
// ===============================
// APPLY SERVICE PRICING (freight + handling + insurance from the service type)
// ===============================
exports.applyServicePricingSchema = zod_1.z.object({
    body: zod_1.z.object({
        shipmentId: stringField("Shipment").trim().min(1, "Shipment is required"),
        // true = delete the existing freight / handling / insurance charges first
        replaceExisting: zod_1.z.boolean({ error: "replaceExisting must be true or false" }).optional(),
    }),
});
