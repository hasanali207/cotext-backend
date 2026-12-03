"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateCustomerSchema = exports.customerShipmentsSchema = exports.customerIdParamSchema = exports.getAllCustomersSchema = exports.createCustomerSchema = void 0;
const zod_1 = require("zod");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const requiredText = (label, min = 2, max = 120) => stringField(label)
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);
const optionalText = (max = 255) => zod_1.z.string().trim().max(max).optional();
const optionalEmail = zod_1.z
    .string()
    .trim()
    .email("Invalid email address")
    .optional()
    .or(zod_1.z.literal(""));
const booleanField = (label) => zod_1.z.boolean({ error: `${label} must be true or false` });
const pageQuery = {
    page: zod_1.z.string().regex(/^\d+$/, "page must be a number").optional(),
    limit: zod_1.z.string().regex(/^\d+$/, "limit must be a number").optional(),
};
// ===============================
// CREATE
// ===============================
exports.createCustomerSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: requiredText("Name"),
        companyName: optionalText(120),
        phone: requiredText("Phone", 5, 30),
        whatsapp: optionalText(30),
        email: optionalEmail,
        country: optionalText(80),
        city: optionalText(80),
        address: optionalText(255),
        notes: optionalText(1000),
        isFrequent: booleanField("isFrequent").optional(),
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllCustomersSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        country: zod_1.z.string().optional(),
        city: zod_1.z.string().optional(),
        isFrequent: zod_1.z
            .enum(["true", "false"], { error: "isFrequent must be true or false" })
            .optional(),
        isActive: zod_1.z
            .enum(["true", "false"], { error: "isActive must be true or false" })
            .optional(),
        ...pageQuery,
        sortBy: zod_1.z.string().optional(),
        sortOrder: zod_1.z
            .enum(["asc", "desc"], { error: "sortOrder must be asc or desc" })
            .optional(),
    }),
});
// ===============================
// GET BY ID / DELETE (params)
// ===============================
exports.customerIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Customer id is required"),
    }),
});
// ===============================
// SHIPMENT HISTORY
// ===============================
exports.customerShipmentsSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Customer id is required"),
    }),
    query: zod_1.z.object({
        ...pageQuery,
    }),
});
// ===============================
// UPDATE
// ===============================
exports.updateCustomerSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Customer id is required"),
    }),
    body: zod_1.z
        .object({
        name: requiredText("Name").optional(),
        companyName: optionalText(120),
        phone: requiredText("Phone", 5, 30).optional(),
        whatsapp: optionalText(30),
        email: optionalEmail,
        country: optionalText(80),
        city: optionalText(80),
        address: optionalText(255),
        notes: optionalText(1000),
        isFrequent: booleanField("isFrequent").optional(),
        isActive: booleanField("isActive").optional(),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
