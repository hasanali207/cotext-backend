"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateBranchSchema = exports.branchIdParamSchema = exports.getAllBranchesSchema = exports.createBranchSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const codeSchema = stringField("Branch code")
    .trim()
    .min(2, "Branch code must be at least 2 characters")
    .max(20, "Branch code must be at most 20 characters")
    .regex(/^[A-Za-z0-9_-]+$/, "Branch code can contain only letters, numbers, - and _");
const requiredText = (label, max = 120) => stringField(label)
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(max, `${label} must be at most ${max} characters`);
const optionalText = (max = 255) => zod_1.z.string().trim().max(max).optional();
const optionalEmail = zod_1.z
    .string()
    .trim()
    .email("Invalid email address")
    .optional()
    .or(zod_1.z.literal(""));
const branchTypeSchema = zod_1.z.enum(client_1.BranchType, {
    error: "type must be BRANCH, HUB or WAREHOUSE",
});
// ===============================
// CREATE
// ===============================
exports.createBranchSchema = zod_1.z.object({
    body: zod_1.z.object({
        code: codeSchema,
        name: requiredText("Name"),
        type: branchTypeSchema.optional(),
        country: requiredText("Country", 80),
        city: requiredText("City", 80),
        address: optionalText(255),
        phone: optionalText(30),
        email: optionalEmail,
        contactPerson: optionalText(120),
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllBranchesSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        type: branchTypeSchema.optional(),
        country: zod_1.z.string().optional(),
        city: zod_1.z.string().optional(),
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
exports.branchIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Branch id is required"),
    }),
});
// ===============================
// UPDATE
// ===============================
exports.updateBranchSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Branch id is required"),
    }),
    body: zod_1.z
        .object({
        code: codeSchema.optional(),
        name: requiredText("Name").optional(),
        type: branchTypeSchema.optional(),
        country: requiredText("Country", 80).optional(),
        city: requiredText("City", 80).optional(),
        address: optionalText(255),
        phone: optionalText(30),
        email: optionalEmail,
        contactPerson: optionalText(120),
        isActive: zod_1.z
            .boolean({ error: "isActive must be true or false" })
            .optional(),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
