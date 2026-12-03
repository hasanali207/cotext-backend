"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatusSettingServices = void 0;
const http_status_1 = __importDefault(require("http-status"));
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const statusSetting_constant_1 = require("./statusSetting.constant");
// "" / "   " -> null, otherwise trimmed string
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
// Statuses are a fixed enum, so rows are created automatically (never by hand).
const ensureDefaults = async () => {
    const count = await prisma_1.default.statusSetting.count();
    if (count >= statusSetting_constant_1.DEFAULT_STATUS_SETTINGS.length)
        return;
    await prisma_1.default.statusSetting.createMany({
        data: statusSetting_constant_1.DEFAULT_STATUS_SETTINGS.map((item) => ({
            ...item,
            isPublicVisible: true,
            isActive: true,
        })),
        skipDuplicates: true,
    });
};
// ===============================
// GET ALL (small fixed list, no pagination)
// ===============================
const getAllStatusSettings = async (params) => {
    await ensureDefaults();
    const { searchTerm, isActive, isException } = params;
    const where = {
        ...(searchTerm && {
            OR: statusSetting_constant_1.STATUS_SETTING_SEARCHABLE_FIELDS.map((field) => ({
                [field]: { contains: searchTerm, mode: "insensitive" },
            })),
        }),
        ...(isActive !== undefined && { isActive: String(isActive) === "true" }),
        ...(isException !== undefined && {
            isException: String(isException) === "true",
        }),
    };
    return prisma_1.default.statusSetting.findMany({
        where,
        orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
    });
};
// ===============================
// GET PUBLIC STATUS FLOW (no login, tracking page)
// ===============================
const getPublicStatusFlow = async () => {
    await ensureDefaults();
    const rows = await prisma_1.default.statusSetting.findMany({
        where: { isActive: true, isPublicVisible: true },
        orderBy: { sortOrder: "asc" },
        select: {
            status: true,
            label: true,
            publicLabel: true,
            color: true,
            sortOrder: true,
            isException: true,
        },
    });
    return rows.map((row) => ({
        status: row.status,
        label: row.publicLabel || row.label,
        color: row.color,
        sortOrder: row.sortOrder,
        isException: row.isException,
    }));
};
// ===============================
// GET BY ID
// ===============================
const getStatusSettingById = async (id) => {
    const setting = await prisma_1.default.statusSetting.findUnique({ where: { id } });
    if (!setting) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, statusSetting_constant_1.StatusSettingMessages.NOT_FOUND);
    }
    return setting;
};
// ===============================
// UPDATE
// ===============================
const updateStatusSetting = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await tx.statusSetting.findUnique({ where: { id } });
        if (!old) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, statusSetting_constant_1.StatusSettingMessages.NOT_FOUND);
        }
        const data = {};
        for (const key of statusSetting_constant_1.STATUS_SETTING_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            if (typeof value === "string") {
                data[key] = statusSetting_constant_1.STATUS_SETTING_NULLABLE_FIELDS.includes(key)
                    ? toNullable(value)
                    : value.trim();
            }
            else {
                data[key] = value;
            }
        }
        const updated = await tx.statusSetting.update({
            where: { id },
            data: data,
        });
        // Audit only the fields that were sent
        const oldData = {};
        for (const key of Object.keys(data)) {
            oldData[key] = old[key];
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE",
                entity: "StatusSetting",
                entityId: id,
                oldData: oldData,
                newData: data,
            },
        });
        return updated;
    });
};
// ===============================
// RESET TO DEFAULT
// ===============================
const resetStatusSetting = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await tx.statusSetting.findUnique({ where: { id } });
        if (!old) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, statusSetting_constant_1.StatusSettingMessages.NOT_FOUND);
        }
        const defaults = statusSetting_constant_1.DEFAULT_STATUS_SETTINGS.find((item) => item.status === old.status);
        if (!defaults) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, statusSetting_constant_1.StatusSettingMessages.NOT_FOUND);
        }
        const updated = await tx.statusSetting.update({
            where: { id },
            data: {
                label: defaults.label,
                publicLabel: defaults.publicLabel,
                description: null,
                color: defaults.color,
                sortOrder: defaults.sortOrder,
                notifyCustomer: defaults.notifyCustomer,
                isPublicVisible: true,
                isActive: true,
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "RESET",
                entity: "StatusSetting",
                entityId: id,
                oldData: {
                    label: old.label,
                    publicLabel: old.publicLabel,
                    color: old.color,
                    sortOrder: old.sortOrder,
                    isActive: old.isActive,
                },
                newData: {
                    label: updated.label,
                    publicLabel: updated.publicLabel,
                    color: updated.color,
                    sortOrder: updated.sortOrder,
                    isActive: updated.isActive,
                },
            },
        });
        return updated;
    });
};
exports.StatusSettingServices = {
    getAllStatusSettings,
    getPublicStatusFlow,
    getStatusSettingById,
    updateStatusSetting,
    resetStatusSetting,
};
