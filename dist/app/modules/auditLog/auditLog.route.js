"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const auditLog_controller_1 = require("./auditLog.controller");
const auditLog_validation_1 = require("./auditLog.validation");
const router = express_1.default.Router();
// The audit trail is read-only: there is no create, update or delete.
// Get all audit logs with pagination, search and filters
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(auditLog_validation_1.getAllAuditLogsSchema), auditLog_controller_1.AuditLogControllers.getAllAuditLogs);
// Entities and actions that exist in the log (for the filter dropdowns)
router.get("/facets", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), auditLog_controller_1.AuditLogControllers.getFacets);
// Download the filtered logs as CSV
router.get("/export", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(auditLog_validation_1.exportAuditLogsSchema), auditLog_controller_1.AuditLogControllers.exportAuditLogs);
// Retention policy: count (default) or delete the logs older than the retention period
router.post("/purge-expired", (0, auth_1.default)(client_1.UserRole.OWNER), (0, validateRequest_1.default)(auditLog_validation_1.purgeAuditLogsSchema), auditLog_controller_1.AuditLogControllers.purgeExpired);
// Get one audit log with its old and new values
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(auditLog_validation_1.auditLogIdParamSchema), auditLog_controller_1.AuditLogControllers.getAuditLogById);
exports.AuditLogRoutes = router;
