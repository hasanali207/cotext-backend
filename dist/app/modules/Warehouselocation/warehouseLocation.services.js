"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WarehouseLocationServices = void 0;
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const warehouseLocation_constant_1 = require("./warehouseLocation.constant");
// "" / "   " -> null, otherwise trimmed string
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
const normalizeCode = (code) => code.trim().toUpperCase();
const branchSelect = { select: { id: true, code: true, name: true } };
// ===============================
// CREATE
// ===============================
const createWarehouseLocation = async (payload, actor) => {
    const code = normalizeCode(payload.code);
    return prisma_1.default.$transaction(async (tx) => {
        const branch = await tx.branch.findUnique({
            where: { id: payload.branchId },
            select: { id: true, isActive: true },
        });
        if (!branch) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, warehouseLocation_constant_1.WarehouseLocationMessages.BRANCH_NOT_FOUND);
        }
        if (!branch.isActive) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, warehouseLocation_constant_1.WarehouseLocationMessages.BRANCH_INACTIVE);
        }
        const exists = await tx.warehouseLocation.findUnique({
            where: { branchId_code: { branchId: branch.id, code } },
            select: { id: true },
        });
        if (exists) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, warehouseLocation_constant_1.WarehouseLocationMessages.CODE_EXISTS);
        }
        const location = await tx.warehouseLocation.create({
            data: {
                branchId: branch.id,
                code,
                description: toNullable(payload.description),
            },
            include: { branch: branchSelect },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CREATE",
                entity: "WarehouseLocation",
                entityId: location.id,
                newData: {
                    branchId: location.branchId,
                    code: location.code,
                    description: location.description,
                },
            },
        });
        return location;
    });
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllWarehouseLocations = async (params, options) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, branchId, isActive } = params;
    const where = {
        ...(searchTerm && {
            OR: [
                { code: { contains: searchTerm, mode: "insensitive" } },
                { description: { contains: searchTerm, mode: "insensitive" } },
                { branch: { name: { contains: searchTerm, mode: "insensitive" } } },
            ],
        }),
        ...(branchId && { branchId }),
        ...(isActive !== undefined && {
            isActive: String(isActive) === "true",
        }),
    };
    const orderBy = sortBy && sortOrder && warehouseLocation_constant_1.WAREHOUSE_LOCATION_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [data, total] = await Promise.all([
        prisma_1.default.warehouseLocation.findMany({
            where,
            skip,
            take: limit,
            orderBy,
            include: {
                branch: branchSelect,
                _count: { select: { packages: true } },
            },
        }),
        prisma_1.default.warehouseLocation.count({ where }),
    ]);
    return {
        meta: { page, limit, total },
        data,
    };
};
// ===============================
// GET BY ID
// ===============================
const getWarehouseLocationById = async (id) => {
    const location = await prisma_1.default.warehouseLocation.findUnique({
        where: { id },
        include: {
            branch: { select: { id: true, code: true, name: true, type: true } },
            _count: { select: { packages: true } },
        },
    });
    if (!location) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, warehouseLocation_constant_1.WarehouseLocationMessages.NOT_FOUND);
    }
    return location;
};
// ===============================
// UPDATE
// ===============================
const updateWarehouseLocation = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await tx.warehouseLocation.findUnique({ where: { id } });
        if (!old) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, warehouseLocation_constant_1.WarehouseLocationMessages.NOT_FOUND);
        }
        const data = {};
        for (const key of warehouseLocation_constant_1.WAREHOUSE_LOCATION_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            if (typeof value === "string") {
                if (key === "code") {
                    data[key] = normalizeCode(value);
                }
                else if (warehouseLocation_constant_1.WAREHOUSE_LOCATION_NULLABLE_FIELDS.includes(key)) {
                    data[key] = toNullable(value);
                }
                else {
                    data[key] = value.trim();
                }
            }
            else {
                data[key] = value;
            }
        }
        if (typeof data.code === "string" && data.code !== old.code) {
            const exists = await tx.warehouseLocation.findUnique({
                where: { branchId_code: { branchId: old.branchId, code: data.code } },
                select: { id: true },
            });
            if (exists) {
                throw new ApiErrors_1.default(http_status_1.default.CONFLICT, warehouseLocation_constant_1.WarehouseLocationMessages.CODE_EXISTS);
            }
        }
        const updated = await tx.warehouseLocation.update({
            where: { id },
            data: data,
            include: { branch: branchSelect },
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
                entity: "WarehouseLocation",
                entityId: id,
                oldData: oldData,
                newData: data,
            },
        });
        return updated;
    });
};
// ===============================
// DELETE
// ===============================
const deleteWarehouseLocation = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const location = await tx.warehouseLocation.findUnique({
            where: { id },
            include: { _count: { select: { packages: true } } },
        });
        if (!location) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, warehouseLocation_constant_1.WarehouseLocationMessages.NOT_FOUND);
        }
        // Never silently unlink packages from their storage location.
        if (location._count.packages > 0) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, warehouseLocation_constant_1.WarehouseLocationMessages.IN_USE);
        }
        await tx.warehouseLocation.delete({ where: { id } });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DELETE",
                entity: "WarehouseLocation",
                entityId: id,
                oldData: {
                    branchId: location.branchId,
                    code: location.code,
                    description: location.description,
                },
            },
        });
        return { id, message: warehouseLocation_constant_1.WarehouseLocationMessages.DELETED };
    });
};
exports.WarehouseLocationServices = {
    createWarehouseLocation,
    getAllWarehouseLocations,
    getWarehouseLocationById,
    updateWarehouseLocation,
    deleteWarehouseLocation,
};
