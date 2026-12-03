"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateChargeSchema = exports.updateServiceTypeSchema = exports.serviceTypeIdParamSchema = exports.getAllServiceTypesSchema = exports.createServiceTypeSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const codeSchema = stringField("Service code")
    .trim()
    .min(2, "Service code must be at least 2 characters")
    .max(20, "Service code must be at most 20 characters")
    .regex(/^[A-Za-z0-9_-]+$/, "Service code can contain only letters, numbers, - and _");
const nameSchema = stringField("Name")
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120, "Name must be at most 120 characters");
const optionalDescription = zod_1.z
    .string()
    .trim()
    .max(500, "Description must be at most 500 characters")
    .optional();
// Money columns are Decimal(14,2): send numbers, not strings
const money = (label) => zod_1.z
    .number({ error: `${label} must be a number` })
    .min(0, `${label} cannot be negative`)
    .max(999999999999.99, `${label} is too large`);
// Decimal(6,3): percent between 0 and 100
const insuranceRate = zod_1.z
    .number({ error: "Insurance rate must be a number" })
    .min(0, "Insurance rate cannot be negative")
    .max(100, "Insurance rate cannot be more than 100");
const estimatedDays = zod_1.z
    .number({ error: "Estimated days must be a number" })
    .int("Estimated days must be a whole number")
    .min(1, "Estimated days must be at least 1")
    .max(365, "Estimated days must be at most 365");
const cargoModeSchema = zod_1.z.enum(client_1.CargoMode, {
    error: "cargoMode must be AIR, SEA, ROAD or MULTIMODAL",
});
const pricingTypeSchema = zod_1.z.enum(client_1.PricingType, {
    error: "pricingType must be FLAT or WEIGHT_BASED",
});
// ===============================
// CREATE
// ===============================
exports.createServiceTypeSchema = zod_1.z.object({
    body: zod_1.z.object({
        code: codeSchema,
        name: nameSchema,
        description: optionalDescription,
        cargoMode: cargoModeSchema.optional(),
        pricingType: pricingTypeSchema.optional(),
        baseCharge: money("Base charge").optional(),
        perKgRate: money("Per-kg rate").optional(),
        minCharge: money("Minimum charge").optional(),
        handlingFee: money("Handling fee").optional(),
        insuranceRatePercent: insuranceRate.optional(),
        estimatedDays: estimatedDays.optional(),
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllServiceTypesSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        cargoMode: cargoModeSchema.optional(),
        pricingType: pricingTypeSchema.optional(),
        isActive: zod_1.z
            .enum(["true", "false"], { error: "isActive must be true or false" })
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
// GET BY ID / DELETE (params)
// ===============================
exports.serviceTypeIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Service type id is required"),
    }),
});
// ===============================
// UPDATE
// ===============================
exports.updateServiceTypeSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Service type id is required"),
    }),
    body: zod_1.z
        .object({
        code: codeSchema.optional(),
        name: nameSchema.optional(),
        description: optionalDescription,
        cargoMode: cargoModeSchema.optional(),
        pricingType: pricingTypeSchema.optional(),
        baseCharge: money("Base charge").optional(),
        perKgRate: money("Per-kg rate").optional(),
        minCharge: money("Minimum charge").optional(),
        handlingFee: money("Handling fee").optional(),
        insuranceRatePercent: insuranceRate.optional(),
        // null clears the value
        estimatedDays: estimatedDays.nullable().optional(),
        isActive: zod_1.z.boolean({ error: "isActive must be true or false" }).optional(),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
// ===============================
// CALCULATE CHARGE
// ===============================
exports.calculateChargeSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Service type id is required"),
    }),
    body: zod_1.z.object({
        weight: money("Weight"),
        declaredValue: money("Declared value").optional(),
    }),
});
