"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.purgeAuditLogsSchema = exports.auditLogIdParamSchema = exports.exportAuditLogsSchema = exports.getAllAuditLogsSchema = void 0;
const zod_1 = require("zod");
const dateString = (label) => zod_1.z
    .string({ error: `${label} must be a date` })
    .refine((value) => !Number.isNaN(Date.parse(value)), {
    error: `${label} must be a valid date`,
});
const filters = {
    searchTerm: zod_1.z.string().optional(),
    entity: zod_1.z.string().optional(),
    action: zod_1.z.string().optional(),
    userId: zod_1.z.string().optional(),
    entityId: zod_1.z.string().optional(),
    from: dateString("from").optional(),
    to: dateString("to").optional(),
};
// ===============================
// GET ALL (query)
// ===============================
exports.getAllAuditLogsSchema = zod_1.z.object({
    query: zod_1.z.object({
        ...filters,
        page: zod_1.z.string().regex(/^\d+$/, "page must be a number").optional(),
        limit: zod_1.z.string().regex(/^\d+$/, "limit must be a number").optional(),
        sortBy: zod_1.z.string().optional(),
        sortOrder: zod_1.z
            .enum(["asc", "desc"], { error: "sortOrder must be asc or desc" })
            .optional(),
    }),
});
// ===============================
// EXPORT (same filters, no pagination)
// ===============================
exports.exportAuditLogsSchema = zod_1.z.object({
    query: zod_1.z.object({ ...filters }),
});
// ===============================
// GET BY ID (params)
// ===============================
exports.auditLogIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Audit log id is required"),
    }),
});
// ===============================
// PURGE EXPIRED (older than the retention period of the company settings)
// ===============================
exports.purgeAuditLogsSchema = zod_1.z.object({
    body: zod_1.z.object({
        // true (default) only counts what would be deleted
        dryRun: zod_1.z.boolean({ error: "dryRun must be true or false" }).optional(),
    }),
});
