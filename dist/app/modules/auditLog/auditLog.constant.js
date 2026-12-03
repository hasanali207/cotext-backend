"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogMessages = exports.MAX_EXPORT_ROWS = exports.AUDIT_LOG_SORTABLE_FIELDS = exports.AUDIT_LOG_FILTERABLE_FIELDS = void 0;
// Query params accepted by GET /audit-logs and /audit-logs/export (besides pagination options)
exports.AUDIT_LOG_FILTERABLE_FIELDS = [
    "searchTerm",
    "entity",
    "action",
    "userId",
    "entityId",
    "from",
    "to",
];
exports.AUDIT_LOG_SORTABLE_FIELDS = ["createdAt", "action", "entity"];
// Most rows in one CSV export
exports.MAX_EXPORT_ROWS = 10000;
exports.AuditLogMessages = {
    RETRIEVED_ALL: "Audit logs retrieved successfully",
    RETRIEVED: "Audit log retrieved successfully",
    FACETS: "Audit log filters retrieved successfully",
    PURGE_PREVIEW: "Expired audit logs counted. Nothing was deleted",
    PURGED: "Expired audit logs deleted successfully",
    NOT_FOUND: "Audit log not found",
    NO_RETENTION: "No retention period is set. Set 'Data retention (days)' in the company settings first",
};
