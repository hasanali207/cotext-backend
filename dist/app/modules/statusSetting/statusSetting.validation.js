"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateStatusSettingSchema = exports.statusSettingIdParamSchema = exports.getAllStatusSettingsSchema = void 0;
const zod_1 = require("zod");
const hexColor = zod_1.z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color must look like #22C55E")
    .optional()
    .or(zod_1.z.literal(""));
const booleanField = (label) => zod_1.z.boolean({ error: `${label} must be true or false` });
// ===============================
// GET ALL (query)
// ===============================
exports.getAllStatusSettingsSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        isActive: zod_1.z
            .enum(["true", "false"], { error: "isActive must be true or false" })
            .optional(),
        isException: zod_1.z
            .enum(["true", "false"], { error: "isException must be true or false" })
            .optional(),
    }),
});
// ===============================
// GET BY ID / RESET (params)
// ===============================
exports.statusSettingIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Status setting id is required"),
    }),
});
// ===============================
// UPDATE
// ===============================
exports.updateStatusSettingSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Status setting id is required"),
    }),
    body: zod_1.z
        .object({
        label: zod_1.z
            .string({ error: "Label must be a string" })
            .trim()
            .min(2, "Label must be at least 2 characters")
            .max(60, "Label must be at most 60 characters")
            .optional(),
        publicLabel: zod_1.z.string().trim().max(60).optional(),
        description: zod_1.z.string().trim().max(255).optional(),
        color: hexColor,
        sortOrder: zod_1.z
            .number({ error: "Sort order must be a number" })
            .int("Sort order must be a whole number")
            .min(0, "Sort order cannot be negative")
            .max(999, "Sort order must be at most 999")
            .optional(),
        isPublicVisible: booleanField("isPublicVisible").optional(),
        isActive: booleanField("isActive").optional(),
        notifyCustomer: booleanField("notifyCustomer").optional(),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
