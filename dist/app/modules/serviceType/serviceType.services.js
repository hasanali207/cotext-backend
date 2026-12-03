"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServiceTypeServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const serviceType_constant_1 = require("./serviceType.constant");
// "" / "   " -> null, otherwise trimmed string
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
const normalizeCode = (code) => code.trim().toUpperCase();
// Decimal values are stored as strings inside audit JSON
const serialize = (value) => value instanceof client_1.Prisma.Decimal ? value.toString() : value;
const isPositive = (value) => new client_1.Prisma.Decimal(value).gt(0);
// Flat needs a base charge, weight-based needs a per-kg rate
const assertPricingRules = (rule) => {
    if (rule.pricingType === client_1.PricingType.FLAT && !isPositive(rule.baseCharge)) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, serviceType_constant_1.ServiceTypeMessages.FLAT_NEEDS_BASE);
    }
    if (rule.pricingType === client_1.PricingType.WEIGHT_BASED &&
        !isPositive(rule.perKgRate)) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, serviceType_constant_1.ServiceTypeMessages.WEIGHT_NEEDS_RATE);
    }
};
// ===============================
// CREATE
// ===============================
const createServiceType = async (payload, actor) => {
    const code = normalizeCode(payload.code);
    const pricingType = payload.pricingType ?? client_1.PricingType.WEIGHT_BASED;
    const baseCharge = payload.baseCharge ?? 0;
    const perKgRate = payload.perKgRate ?? 0;
    assertPricingRules({ pricingType, baseCharge, perKgRate });
    return prisma_1.default.$transaction(async (tx) => {
        const exists = await tx.serviceType.findUnique({
            where: { code },
            select: { id: true },
        });
        if (exists) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, serviceType_constant_1.ServiceTypeMessages.CODE_EXISTS);
        }
        const serviceType = await tx.serviceType.create({
            data: {
                code,
                name: payload.name.trim(),
                description: toNullable(payload.description),
                cargoMode: payload.cargoMode ?? client_1.CargoMode.ROAD,
                pricingType,
                baseCharge,
                perKgRate,
                minCharge: payload.minCharge ?? 0,
                handlingFee: payload.handlingFee ?? 0,
                insuranceRatePercent: payload.insuranceRatePercent ?? 0,
                estimatedDays: payload.estimatedDays ?? null,
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CREATE",
                entity: "ServiceType",
                entityId: serviceType.id,
                newData: {
                    code: serviceType.code,
                    name: serviceType.name,
                    cargoMode: serviceType.cargoMode,
                    pricingType: serviceType.pricingType,
                    baseCharge: serviceType.baseCharge.toString(),
                    perKgRate: serviceType.perKgRate.toString(),
                },
            },
        });
        return serviceType;
    });
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllServiceTypes = async (params, options) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, cargoMode, pricingType, isActive } = params;
    const where = {
        ...(searchTerm && {
            OR: serviceType_constant_1.SERVICE_TYPE_SEARCHABLE_FIELDS.map((field) => ({
                [field]: { contains: searchTerm, mode: "insensitive" },
            })),
        }),
        ...(cargoMode && { cargoMode }),
        ...(pricingType && { pricingType }),
        ...(isActive !== undefined && {
            isActive: String(isActive) === "true",
        }),
    };
    const orderBy = sortBy && sortOrder && serviceType_constant_1.SERVICE_TYPE_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [data, total] = await Promise.all([
        prisma_1.default.serviceType.findMany({
            where,
            skip,
            take: limit,
            orderBy,
            include: { _count: { select: { shipments: true } } },
        }),
        prisma_1.default.serviceType.count({ where }),
    ]);
    return {
        meta: { page, limit, total },
        data,
    };
};
// ===============================
// GET BY ID
// ===============================
const getServiceTypeById = async (id) => {
    const serviceType = await prisma_1.default.serviceType.findUnique({
        where: { id },
        include: { _count: { select: { shipments: true } } },
    });
    if (!serviceType) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, serviceType_constant_1.ServiceTypeMessages.NOT_FOUND);
    }
    return serviceType;
};
// ===============================
// UPDATE
// ===============================
const updateServiceType = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await tx.serviceType.findUnique({ where: { id } });
        if (!old) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, serviceType_constant_1.ServiceTypeMessages.NOT_FOUND);
        }
        const data = {};
        for (const key of serviceType_constant_1.SERVICE_TYPE_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            if (typeof value === "string") {
                if (key === "code") {
                    data[key] = normalizeCode(value);
                }
                else if (serviceType_constant_1.SERVICE_TYPE_NULLABLE_FIELDS.includes(key)) {
                    data[key] = toNullable(value);
                }
                else {
                    data[key] = value.trim();
                }
            }
            else {
                // numbers, booleans and null (clears estimatedDays)
                data[key] = value;
            }
        }
        // Check the pricing rule against the final (merged) values
        assertPricingRules({
            pricingType: data.pricingType ?? old.pricingType,
            baseCharge: data.baseCharge ?? old.baseCharge,
            perKgRate: data.perKgRate ?? old.perKgRate,
        });
        if (typeof data.code === "string" && data.code !== old.code) {
            const exists = await tx.serviceType.findUnique({
                where: { code: data.code },
                select: { id: true },
            });
            if (exists) {
                throw new ApiErrors_1.default(http_status_1.default.CONFLICT, serviceType_constant_1.ServiceTypeMessages.CODE_EXISTS);
            }
        }
        const updated = await tx.serviceType.update({
            where: { id },
            data: data,
        });
        // Audit only the fields that were sent
        const oldData = {};
        for (const key of Object.keys(data)) {
            oldData[key] = serialize(old[key]);
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE",
                entity: "ServiceType",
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
const deleteServiceType = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const serviceType = await tx.serviceType.findUnique({
            where: { id },
            include: { _count: { select: { shipments: true } } },
        });
        if (!serviceType) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, serviceType_constant_1.ServiceTypeMessages.NOT_FOUND);
        }
        // Never silently drop history: block delete when shipments use it.
        if (serviceType._count.shipments > 0) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, serviceType_constant_1.ServiceTypeMessages.IN_USE);
        }
        await tx.serviceType.delete({ where: { id } });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DELETE",
                entity: "ServiceType",
                entityId: id,
                oldData: {
                    code: serviceType.code,
                    name: serviceType.name,
                    cargoMode: serviceType.cargoMode,
                    pricingType: serviceType.pricingType,
                },
            },
        });
        return { id, message: serviceType_constant_1.ServiceTypeMessages.DELETED };
    });
};
// ===============================
// CALCULATE CHARGE (pricing rule preview, used when booking)
// freight   = FLAT: baseCharge | WEIGHT_BASED: baseCharge + perKgRate * weight
//             (never below minCharge)
// handling  = handlingFee
// insurance = declaredValue * insuranceRatePercent / 100
// ===============================
const round2 = (value) => value.toDecimalPlaces(2).toNumber();
const calculateCharge = async (id, payload) => {
    const serviceType = await prisma_1.default.serviceType.findUnique({ where: { id } });
    if (!serviceType) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, serviceType_constant_1.ServiceTypeMessages.NOT_FOUND);
    }
    if (!serviceType.isActive) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, serviceType_constant_1.ServiceTypeMessages.INACTIVE);
    }
    const weight = new client_1.Prisma.Decimal(payload.weight);
    let freight = serviceType.pricingType === client_1.PricingType.FLAT
        ? serviceType.baseCharge
        : serviceType.baseCharge.plus(serviceType.perKgRate.mul(weight));
    if (freight.lt(serviceType.minCharge)) {
        freight = serviceType.minCharge;
    }
    const handling = serviceType.handlingFee;
    const insurance = payload.declaredValue
        ? new client_1.Prisma.Decimal(payload.declaredValue)
            .mul(serviceType.insuranceRatePercent)
            .div(100)
        : new client_1.Prisma.Decimal(0);
    const total = freight.plus(handling).plus(insurance);
    return {
        serviceType: {
            id: serviceType.id,
            code: serviceType.code,
            name: serviceType.name,
            pricingType: serviceType.pricingType,
        },
        weight: payload.weight,
        declaredValue: payload.declaredValue ?? 0,
        freight: round2(freight),
        handling: round2(handling),
        insurance: round2(insurance),
        total: round2(total),
    };
};
exports.ServiceTypeServices = {
    createServiceType,
    getAllServiceTypes,
    getServiceTypeById,
    updateServiceType,
    deleteServiceType,
    calculateCharge,
};
