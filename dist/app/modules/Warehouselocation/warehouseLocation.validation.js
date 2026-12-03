"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateWarehouseLocationSchema = exports.warehouseLocationIdParamSchema = exports.getAllWarehouseLocationsSchema = exports.createWarehouseLocationSchema = void 0;
const zod_1 = require("zod");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const codeSchema = stringField("Location code")
    .trim()
    .min(1, "Location code is required")
    .max(30, "Location code must be at most 30 characters")
    .regex(/^[A-Za-z0-9_-]+$/, "Location code can contain only letters, numbers, - and _");
const optionalDescription = zod_1.z
    .string()
    .trim()
    .max(255, "Description must be at most 255 characters")
    .optional();
// ===============================
// CREATE
// ===============================
exports.createWarehouseLocationSchema = zod_1.z.object({
    body: zod_1.z.object({
        branchId: stringField("branchId").trim().min(1, "branchId is required"),
        code: codeSchema,
        description: optionalDescription,
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllWarehouseLocationsSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        branchId: zod_1.z.string().optional(),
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
exports.warehouseLocationIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Warehouse location id is required"),
    }),
});
// ===============================
// UPDATE
// ===============================
exports.updateWarehouseLocationSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Warehouse location id is required"),
    }),
    body: zod_1.z
        .object({
        code: codeSchema.optional(),
        description: optionalDescription,
        isActive: zod_1.z.boolean({ error: "isActive must be true or false" }).optional(),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
