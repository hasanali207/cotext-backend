"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChargeServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const shipment_helpers_1 = require("../shipment/shipment.helpers");
const charge_constant_1 = require("./charge.constant");
const listInclude = {
    shipment: {
        select: { id: true, trackingNumber: true, status: true, recordStatus: true, currency: true },
    },
};
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
// Shipment must be reachable by the actor, not cancelled, and not already invoiced
const assertShipmentChargeable = async (tx, shipmentId, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const shipment = await tx.shipment.findFirst({
        where: { AND: [{ id: shipmentId }, scope] },
        select: { id: true, trackingNumber: true, recordStatus: true },
    });
    if (!shipment) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, charge_constant_1.ChargeMessages.SHIPMENT_NOT_FOUND);
    }
    if (shipment.recordStatus === client_1.ShipmentRecordStatus.CANCELLED) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, charge_constant_1.ChargeMessages.SHIPMENT_CANCELLED);
    }
    const issued = await tx.invoice.count({
        where: { shipmentId, status: { in: charge_constant_1.LOCKING_INVOICE_STATUSES } },
    });
    if (issued > 0) {
        throw new ApiErrors_1.default(http_status_1.default.CONFLICT, charge_constant_1.ChargeMessages.INVOICE_ISSUED);
    }
    return shipment;
};
const findAccessibleCharge = async (tx, id, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const charge = await tx.chargeItem.findFirst({
        where: { AND: [{ id }, { shipment: scope }] },
    });
    if (!charge) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, charge_constant_1.ChargeMessages.NOT_FOUND);
    }
    return charge;
};
// ===============================
// CREATE
// ===============================
const createCharge = async (payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const shipment = await assertShipmentChargeable(tx, payload.shipmentId, actor);
        const charge = await tx.chargeItem.create({
            data: {
                shipmentId: shipment.id,
                type: payload.type,
                description: toNullable(payload.description),
                amount: payload.amount,
            },
            include: listInclude,
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CREATE",
                entity: "ChargeItem",
                entityId: charge.id,
                newData: {
                    shipmentId: shipment.id,
                    trackingNumber: shipment.trackingNumber,
                    type: charge.type,
                    amount: charge.amount.toString(),
                },
            },
        });
        return charge;
    });
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllCharges = async (params, options, actor) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, shipmentId, type } = params;
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const conditions = [{ shipment: scope }];
    if (searchTerm) {
        const contains = { contains: searchTerm, mode: "insensitive" };
        conditions.push({
            OR: [{ description: contains }, { shipment: { trackingNumber: contains } }],
        });
    }
    conditions.push({
        ...(shipmentId && { shipmentId }),
        ...(type && { type }),
    });
    const where = { AND: conditions };
    const orderBy = sortBy && sortOrder && charge_constant_1.CHARGE_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [data, total, sum] = await Promise.all([
        prisma_1.default.chargeItem.findMany({ where, skip, take: limit, orderBy, include: listInclude }),
        prisma_1.default.chargeItem.count({ where }),
        prisma_1.default.chargeItem.aggregate({ where, _sum: { amount: true } }),
    ]);
    return {
        meta: { page, limit, total },
        // total of every charge that matches the filters (not only this page)
        totalAmount: sum._sum.amount ?? new client_1.Prisma.Decimal(0),
        data,
    };
};
// ===============================
// GET BY ID
// ===============================
const getChargeById = async (id, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const charge = await prisma_1.default.chargeItem.findFirst({
        where: { AND: [{ id }, { shipment: scope }] },
        include: listInclude,
    });
    if (!charge) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, charge_constant_1.ChargeMessages.NOT_FOUND);
    }
    return charge;
};
// ===============================
// UPDATE
// ===============================
const updateCharge = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessibleCharge(tx, id, actor);
        await assertShipmentChargeable(tx, old.shipmentId, actor);
        const data = {};
        for (const key of charge_constant_1.CHARGE_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            data[key] =
                typeof value === "string" && charge_constant_1.CHARGE_NULLABLE_FIELDS.includes(key)
                    ? toNullable(value)
                    : value;
        }
        const updated = await tx.chargeItem.update({
            where: { id },
            data: data,
            include: listInclude,
        });
        // Audit only the fields that were sent
        const oldData = {};
        for (const key of Object.keys(data)) {
            const value = old[key];
            oldData[key] = value instanceof client_1.Prisma.Decimal ? value.toString() : value;
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE",
                entity: "ChargeItem",
                entityId: id,
                oldData: JSON.parse(JSON.stringify(oldData)),
                newData: JSON.parse(JSON.stringify(data)),
            },
        });
        return updated;
    });
};
// ===============================
// DELETE
// ===============================
const deleteCharge = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const charge = await findAccessibleCharge(tx, id, actor);
        await assertShipmentChargeable(tx, charge.shipmentId, actor);
        await tx.chargeItem.delete({ where: { id } });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DELETE",
                entity: "ChargeItem",
                entityId: id,
                oldData: {
                    shipmentId: charge.shipmentId,
                    type: charge.type,
                    amount: charge.amount.toString(),
                },
            },
        });
        return { id, message: charge_constant_1.ChargeMessages.DELETED };
    });
};
// ===============================
// APPLY SERVICE PRICING
// freight   = FLAT: baseCharge | WEIGHT_BASED: baseCharge + perKgRate * weight
//             (never below minCharge)
// handling  = handlingFee
// insurance = declaredValue * insuranceRatePercent / 100
// Amounts that come to 0 are skipped.
// ===============================
const applyServicePricing = async (payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const shipment = await assertShipmentChargeable(tx, payload.shipmentId, actor);
        const full = await tx.shipment.findUniqueOrThrow({
            where: { id: shipment.id },
            select: {
                totalWeight: true,
                declaredValue: true,
                serviceType: {
                    select: {
                        name: true,
                        pricingType: true,
                        baseCharge: true,
                        perKgRate: true,
                        minCharge: true,
                        handlingFee: true,
                        insuranceRatePercent: true,
                    },
                },
            },
        });
        const rule = full.serviceType;
        let freight = rule.pricingType === "FLAT"
            ? rule.baseCharge
            : rule.baseCharge.plus(rule.perKgRate.mul(full.totalWeight));
        if (freight.lt(rule.minCharge))
            freight = rule.minCharge;
        const insurance = full.declaredValue
            ? full.declaredValue.mul(rule.insuranceRatePercent).div(100)
            : new client_1.Prisma.Decimal(0);
        const calculated = [
            { type: client_1.ChargeType.FREIGHT, description: `${rule.name} freight`, amount: freight },
            { type: client_1.ChargeType.HANDLING, description: `${rule.name} handling`, amount: rule.handlingFee },
            { type: client_1.ChargeType.INSURANCE, description: `${rule.name} insurance`, amount: insurance },
        ]
            .map((item) => ({ ...item, amount: item.amount.toDecimalPlaces(2) }))
            .filter((item) => item.amount.gt(0));
        if (calculated.length === 0) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, charge_constant_1.ChargeMessages.NOTHING_TO_APPLY);
        }
        const existing = await tx.chargeItem.count({
            where: { shipmentId: shipment.id, type: { in: charge_constant_1.AUTO_PRICING_TYPES } },
        });
        if (existing > 0) {
            if (!payload.replaceExisting) {
                throw new ApiErrors_1.default(http_status_1.default.CONFLICT, charge_constant_1.ChargeMessages.PRICING_EXISTS);
            }
            await tx.chargeItem.deleteMany({
                where: { shipmentId: shipment.id, type: { in: charge_constant_1.AUTO_PRICING_TYPES } },
            });
        }
        await tx.chargeItem.createMany({
            data: calculated.map((item) => ({ shipmentId: shipment.id, ...item })),
        });
        const charges = await tx.chargeItem.findMany({
            where: { shipmentId: shipment.id },
            orderBy: { createdAt: "asc" },
            include: listInclude,
        });
        const total = charges.reduce((sum, item) => sum.plus(item.amount), new client_1.Prisma.Decimal(0));
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "APPLY_PRICING",
                entity: "ChargeItem",
                entityId: shipment.id,
                newData: {
                    trackingNumber: shipment.trackingNumber,
                    created: calculated.map((item) => ({ type: item.type, amount: item.amount.toString() })),
                },
            },
        });
        return { charges, total };
    });
};
exports.ChargeServices = {
    createCharge,
    getAllCharges,
    getChargeById,
    updateCharge,
    deleteCharge,
    applyServicePricing,
};
