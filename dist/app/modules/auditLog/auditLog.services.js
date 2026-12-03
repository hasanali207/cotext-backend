"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogServices = void 0;
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const auditLog_constant_1 = require("./auditLog.constant");
const userSelect = { select: { id: true, name: true, email: true, role: true } };
const listInclude = { user: userSelect };
// The same filters are used by the list and by the CSV export
const buildWhere = (filters) => {
    const { searchTerm, entity, action, userId, entityId, from, to } = filters;
    const conditions = [];
    if (searchTerm) {
        const contains = { contains: searchTerm, mode: "insensitive" };
        conditions.push({
            OR: [
                { action: contains },
                { entity: contains },
                { entityId: contains },
                { reason: contains },
                { user: { name: contains } },
                { user: { email: contains } },
            ],
        });
    }
    conditions.push({
        ...(entity && { entity }),
        ...(action && { action }),
        ...(userId && { userId }),
        ...(entityId && { entityId }),
        ...((from || to) && {
            createdAt: {
                ...(from && { gte: new Date(from) }),
                ...(to && { lte: new Date(to) }),
            },
        }),
    });
    return { AND: conditions };
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllAuditLogs = async (filters, options) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const where = buildWhere(filters);
    const orderBy = sortBy && sortOrder && auditLog_constant_1.AUDIT_LOG_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [data, total] = await Promise.all([
        prisma_1.default.auditLog.findMany({ where, skip, take: limit, orderBy, include: listInclude }),
        prisma_1.default.auditLog.count({ where }),
    ]);
    return { meta: { page, limit, total }, data };
};
// ===============================
// GET BY ID (with the old and new values)
// ===============================
const getAuditLogById = async (id) => {
    const log = await prisma_1.default.auditLog.findUnique({ where: { id }, include: listInclude });
    if (!log) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, auditLog_constant_1.AuditLogMessages.NOT_FOUND);
    }
    return log;
};
// ===============================
// FACETS (what can be filtered on, with counts)
// ===============================
const getFacets = async () => {
    const [entities, actions] = await Promise.all([
        prisma_1.default.auditLog.groupBy({ by: ["entity"], _count: { _all: true }, orderBy: { _count: { entity: "desc" } } }),
        prisma_1.default.auditLog.groupBy({ by: ["action"], _count: { _all: true }, orderBy: { _count: { action: "desc" } } }),
    ]);
    return {
        entities: entities.map((item) => ({ value: item.entity, count: item._count._all })),
        actions: actions.map((item) => ({ value: item.action, count: item._count._all })),
    };
};
// ===============================
// EXPORT (CSV of everything that matches the filters)
// ===============================
// Quotes the cell, and stops spreadsheet formulas (=, +, -, @) from running
const csvCell = (value) => {
    let text = value === null || value === undefined ? "" : typeof value === "string" ? value : JSON.stringify(value);
    if (/^[=+\-@]/.test(text))
        text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
};
const exportAuditLogs = async (filters) => {
    const rows = await prisma_1.default.auditLog.findMany({
        where: buildWhere(filters),
        orderBy: { createdAt: "desc" },
        take: auditLog_constant_1.MAX_EXPORT_ROWS,
        include: listInclude,
    });
    const header = [
        "Time",
        "User",
        "Email",
        "Role",
        "Action",
        "Entity",
        "Entity ID",
        "Reason",
        "Old data",
        "New data",
    ];
    const lines = rows.map((row) => [
        row.createdAt.toISOString(),
        row.user?.name,
        row.user?.email,
        row.user?.role,
        row.action,
        row.entity,
        row.entityId,
        row.reason,
        row.oldData,
        row.newData,
    ]
        .map(csvCell)
        .join(","));
    return [header.map(csvCell).join(","), ...lines].join("\r\n");
};
// ===============================
// PURGE EXPIRED (retention policy)
// Deletes logs older than CompanySetting.retentionDays. A dry run (default) only counts.
// ===============================
const purgeExpired = async (payload, actor) => {
    const dryRun = payload.dryRun ?? true;
    const setting = await prisma_1.default.companySetting.findUnique({
        where: { id: "default" },
        select: { retentionDays: true },
    });
    if (!setting?.retentionDays) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, auditLog_constant_1.AuditLogMessages.NO_RETENTION);
    }
    const cutoff = new Date(Date.now() - setting.retentionDays * 24 * 60 * 60 * 1000);
    const where = { createdAt: { lt: cutoff } };
    const count = await prisma_1.default.auditLog.count({ where });
    if (dryRun || count === 0) {
        return { dryRun: true, retentionDays: setting.retentionDays, cutoff, count };
    }
    await prisma_1.default.auditLog.deleteMany({ where });
    // the purge itself is recorded
    await prisma_1.default.auditLog.create({
        data: {
            userId: actor.id,
            action: "PURGE",
            entity: "AuditLog",
            entityId: "retention",
            newData: { deleted: count, olderThan: cutoff.toISOString(), retentionDays: setting.retentionDays },
        },
    });
    return { dryRun: false, retentionDays: setting.retentionDays, cutoff, count };
};
exports.AuditLogServices = {
    getAllAuditLogs,
    getAuditLogById,
    getFacets,
    exportAuditLogs,
    purgeExpired,
};
