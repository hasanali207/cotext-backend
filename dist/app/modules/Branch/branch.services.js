"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BranchServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const branch_constant_1 = require("./branch.constant");
// "" / "   " -> null, otherwise trimmed string
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
const normalizeCode = (code) => code.trim().toUpperCase();
// ===============================
// CREATE
// ===============================
const createBranch = async (payload, actor) => {
    const code = normalizeCode(payload.code);
    return prisma_1.default.$transaction(async (tx) => {
        const exists = await tx.branch.findUnique({
            where: { code },
            select: { id: true },
        });
        if (exists) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, branch_constant_1.BranchMessages.CODE_EXISTS);
        }
        const branch = await tx.branch.create({
            data: {
                code,
                name: payload.name.trim(),
                type: payload.type ?? client_1.BranchType.BRANCH,
                country: payload.country.trim(),
                city: payload.city.trim(),
                address: toNullable(payload.address),
                phone: toNullable(payload.phone),
                email: toNullable(payload.email),
                contactPerson: toNullable(payload.contactPerson),
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CREATE",
                entity: "Branch",
                entityId: branch.id,
                newData: {
                    code: branch.code,
                    name: branch.name,
                    type: branch.type,
                    country: branch.country,
                    city: branch.city,
                },
            },
        });
        return branch;
    });
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllBranches = async (params, options) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, type, country, city, isActive } = params;
    const where = {
        ...(searchTerm && {
            OR: branch_constant_1.BRANCH_SEARCHABLE_FIELDS.map((field) => ({
                [field]: { contains: searchTerm, mode: "insensitive" },
            })),
        }),
        ...(type && { type }),
        ...(country && { country: { equals: country, mode: "insensitive" } }),
        ...(city && { city: { equals: city, mode: "insensitive" } }),
        ...(isActive !== undefined && {
            isActive: String(isActive) === "true",
        }),
    };
    const orderBy = sortBy && sortOrder && branch_constant_1.BRANCH_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [data, total] = await Promise.all([
        prisma_1.default.branch.findMany({
            where,
            skip,
            take: limit,
            orderBy,
            include: {
                _count: { select: { staff: true, locations: true } },
            },
        }),
        prisma_1.default.branch.count({ where }),
    ]);
    return {
        meta: { page, limit, total },
        data,
    };
};
// ===============================
// GET BY ID
// ===============================
const getBranchById = async (id) => {
    const branch = await prisma_1.default.branch.findUnique({
        where: { id },
        include: {
            locations: {
                select: { id: true, code: true, description: true, isActive: true },
                orderBy: { code: "asc" },
            },
            _count: {
                select: {
                    staff: true,
                    locations: true,
                    originShipments: true,
                    destinationShipments: true,
                    currentShipments: true,
                    transfersFrom: true,
                    transfersTo: true,
                },
            },
        },
    });
    if (!branch) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, branch_constant_1.BranchMessages.NOT_FOUND);
    }
    return branch;
};
// ===============================
// UPDATE
// ===============================
const updateBranch = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await tx.branch.findUnique({ where: { id } });
        if (!old) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, branch_constant_1.BranchMessages.NOT_FOUND);
        }
        const data = {};
        for (const key of branch_constant_1.BRANCH_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            if (typeof value === "string") {
                if (key === "code") {
                    data[key] = normalizeCode(value);
                }
                else if (branch_constant_1.BRANCH_NULLABLE_FIELDS.includes(key)) {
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
            const exists = await tx.branch.findUnique({
                where: { code: data.code },
                select: { id: true },
            });
            if (exists) {
                throw new ApiErrors_1.default(http_status_1.default.CONFLICT, branch_constant_1.BranchMessages.CODE_EXISTS);
            }
        }
        const updated = await tx.branch.update({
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
                entity: "Branch",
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
const deleteBranch = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const branch = await tx.branch.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        staff: true,
                        locations: true,
                        originShipments: true,
                        destinationShipments: true,
                        currentShipments: true,
                        events: true,
                        transfersFrom: true,
                        transfersTo: true,
                    },
                },
            },
        });
        if (!branch) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, branch_constant_1.BranchMessages.NOT_FOUND);
        }
        // Never silently drop history: block delete when the branch is referenced.
        const inUse = Object.values(branch._count).some((count) => count > 0);
        if (inUse) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, branch_constant_1.BranchMessages.IN_USE);
        }
        await tx.branch.delete({ where: { id } });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DELETE",
                entity: "Branch",
                entityId: id,
                oldData: {
                    code: branch.code,
                    name: branch.name,
                    type: branch.type,
                    city: branch.city,
                },
            },
        });
        return { id, message: branch_constant_1.BranchMessages.DELETED };
    });
};
exports.BranchServices = {
    createBranch,
    getAllBranches,
    getBranchById,
    updateBranch,
    deleteBranch,
};
