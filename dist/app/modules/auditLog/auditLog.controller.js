"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const auditLog_constant_1 = require("./auditLog.constant");
const auditLog_services_1 = require("./auditLog.services");
const getAllAuditLogs = (0, catchAsync_1.default)(async (req, res) => {
    const filters = (0, pick_1.default)(req.query, [...auditLog_constant_1.AUDIT_LOG_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await auditLog_services_1.AuditLogServices.getAllAuditLogs(filters, options);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: auditLog_constant_1.AuditLogMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
const getAuditLogById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await auditLog_services_1.AuditLogServices.getAuditLogById(id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: auditLog_constant_1.AuditLogMessages.RETRIEVED,
        data: result,
    });
});
const getFacets = (0, catchAsync_1.default)(async (_req, res) => {
    const result = await auditLog_services_1.AuditLogServices.getFacets();
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: auditLog_constant_1.AuditLogMessages.FACETS,
        data: result,
    });
});
// CSV download (not the usual JSON response)
const exportAuditLogs = (0, catchAsync_1.default)(async (req, res) => {
    const filters = (0, pick_1.default)(req.query, [...auditLog_constant_1.AUDIT_LOG_FILTERABLE_FIELDS]);
    const csv = await auditLog_services_1.AuditLogServices.exportAuditLogs(filters);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="audit-log-${new Date().toISOString().slice(0, 10)}.csv"`);
    // BOM so Excel opens it as UTF-8
    res.status(http_status_1.default.OK).send(`\uFEFF${csv}`);
});
const purgeExpired = (0, catchAsync_1.default)(async (req, res) => {
    const result = await auditLog_services_1.AuditLogServices.purgeExpired(req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: result.dryRun ? auditLog_constant_1.AuditLogMessages.PURGE_PREVIEW : auditLog_constant_1.AuditLogMessages.PURGED,
        data: result,
    });
});
exports.AuditLogControllers = {
    getAllAuditLogs,
    getAuditLogById,
    getFacets,
    exportAuditLogs,
    purgeExpired,
};
