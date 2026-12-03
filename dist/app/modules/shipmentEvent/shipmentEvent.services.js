"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShipmentEventServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const shipment_helpers_1 = require("../shipment/shipment.helpers");
const shipment_services_1 = require("../shipment/shipment.services");
const shipmentEvent_constant_1 = require("./shipmentEvent.constant");
// ===============================
// SHARED SELECTS
// ===============================
const listInclude = {
    shipment: {
        select: { id: true, trackingNumber: true, status: true, recordStatus: true },
    },
    branch: { select: { id: true, code: true, name: true } },
    createdBy: { select: { id: true, name: true } },
};
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
// ===============================
// CREATE (note-only event: the shipment status does not change)
// Status changes go through PATCH /shipments/:id/status or the scan endpoints.
// ===============================
const createShipmentEvent = async (payload, actor) => {
    const notes = toNullable(payload.notes);
    const publicNote = toNullable(payload.publicNote);
    const location = toNullable(payload.location);
    if (!notes && !publicNote && !location) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentEvent_constant_1.ShipmentEventMessages.EMPTY_NOTE);
    }
    const eventTime = payload.eventTime ? new Date(payload.eventTime) : new Date();
    if (eventTime.getTime() > Date.now() + 5 * 60 * 1000) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentEvent_constant_1.ShipmentEventMessages.FUTURE_EVENT);
    }
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    return prisma_1.default.$transaction(async (tx) => {
        const shipment = await tx.shipment.findFirst({
            where: { AND: [{ id: payload.shipmentId }, scope] },
            select: { id: true, status: true, recordStatus: true, currentBranchId: true },
        });
        if (!shipment) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, shipmentEvent_constant_1.ShipmentEventMessages.SHIPMENT_NOT_FOUND);
        }
        if (shipment.recordStatus === client_1.ShipmentRecordStatus.DRAFT) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentEvent_constant_1.ShipmentEventMessages.DRAFT_SHIPMENT);
        }
        if (payload.branchId) {
            const branch = await tx.branch.findUnique({
                where: { id: payload.branchId },
                select: { isActive: true },
            });
            if (!branch) {
                throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, shipmentEvent_constant_1.ShipmentEventMessages.BRANCH_NOT_FOUND);
            }
            if (!branch.isActive) {
                throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentEvent_constant_1.ShipmentEventMessages.BRANCH_INACTIVE);
            }
        }
        const event = await tx.shipmentEvent.create({
            data: {
                shipmentId: shipment.id,
                status: shipment.status,
                branchId: payload.branchId ?? shipment.currentBranchId,
                location,
                notes,
                publicNote,
                isPublic: payload.isPublic ?? false,
                eventTime,
                createdById: actor.id,
            },
            include: listInclude,
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CREATE",
                entity: "ShipmentEvent",
                entityId: event.id,
                newData: {
                    shipmentId: shipment.id,
                    status: shipment.status,
                    isPublic: event.isPublic,
                },
            },
        });
        return event;
    });
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllShipmentEvents = async (params, options, actor) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, shipmentId, status, branchId, isPublic, from, to } = params;
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const conditions = [{ shipment: scope }];
    if (searchTerm) {
        const contains = { contains: searchTerm, mode: "insensitive" };
        conditions.push({
            OR: [
                { location: contains },
                { notes: contains },
                { publicNote: contains },
                { shipment: { trackingNumber: contains } },
                { branch: { name: contains } },
            ],
        });
    }
    conditions.push({
        ...(shipmentId && { shipmentId }),
        ...(status && { status }),
        ...(branchId && { branchId }),
        ...(isPublic !== undefined && { isPublic: String(isPublic) === "true" }),
        ...((from || to) && {
            eventTime: {
                ...(from && { gte: new Date(from) }),
                ...(to && { lte: new Date(to) }),
            },
        }),
    });
    const where = { AND: conditions };
    const orderBy = sortBy && sortOrder && shipmentEvent_constant_1.SHIPMENT_EVENT_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { eventTime: "desc" };
    const [data, total] = await Promise.all([
        prisma_1.default.shipmentEvent.findMany({ where, skip, take: limit, orderBy, include: listInclude }),
        prisma_1.default.shipmentEvent.count({ where }),
    ]);
    return {
        meta: { page, limit, total },
        data,
    };
};
// ===============================
// GET BY ID
// ===============================
const getShipmentEventById = async (id, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const event = await prisma_1.default.shipmentEvent.findFirst({
        where: { AND: [{ id }, { shipment: scope }] },
        include: listInclude,
    });
    if (!event) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, shipmentEvent_constant_1.ShipmentEventMessages.NOT_FOUND);
    }
    return event;
};
// ===============================
// UPDATE (wording and visibility only)
// Owner / admin: any event. Branch staff: own event within the typo window.
// ===============================
const updateShipmentEvent = async (id, payload, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    return prisma_1.default.$transaction(async (tx) => {
        const old = await tx.shipmentEvent.findFirst({
            where: { AND: [{ id }, { shipment: scope }] },
        });
        if (!old) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, shipmentEvent_constant_1.ShipmentEventMessages.NOT_FOUND);
        }
        if (actor.role === client_1.UserRole.BRANCH_STAFF) {
            const ageMinutes = (Date.now() - old.createdAt.getTime()) / 60000;
            if (old.createdById !== actor.id || ageMinutes > shipmentEvent_constant_1.EVENT_EDIT_WINDOW_MINUTES) {
                throw new ApiErrors_1.default(http_status_1.default.FORBIDDEN, shipmentEvent_constant_1.ShipmentEventMessages.EDIT_FORBIDDEN);
            }
        }
        const data = {};
        for (const key of shipmentEvent_constant_1.SHIPMENT_EVENT_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            data[key] =
                typeof value === "string" && shipmentEvent_constant_1.SHIPMENT_EVENT_NULLABLE_FIELDS.includes(key)
                    ? toNullable(value)
                    : value;
        }
        const updated = await tx.shipmentEvent.update({
            where: { id },
            data: data,
            include: listInclude,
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
                entity: "ShipmentEvent",
                entityId: id,
                oldData: oldData,
                newData: data,
            },
        });
        return updated;
    });
};
// ===============================
// SCAN: tracking number / manual reference / package barcode -> status update
// Reuses the shipment status rules (forward-only flow, exceptions, finished).
// ===============================
const scanShipment = async (payload, actor) => {
    const { code, ...statusPayload } = payload;
    const found = await shipment_services_1.ShipmentServices.lookupShipment(code, actor);
    const result = await shipment_services_1.ShipmentServices.updateShipmentStatus(found.id, statusPayload, actor);
    return {
        ...result,
        code: code.trim().toUpperCase(),
        matchedPackageNumber: found.matchedPackageNumber,
    };
};
const bulkScan = async (payload, actor) => {
    const { codes, ...statusPayload } = payload;
    const uniqueCodes = [...new Set(codes.map((item) => item.trim().toUpperCase()))];
    const handledShipments = new Set();
    const results = [];
    for (const code of uniqueCodes) {
        try {
            const found = await shipment_services_1.ShipmentServices.lookupShipment(code, actor);
            // several package barcodes of one shipment count once
            if (handledShipments.has(found.id)) {
                results.push({
                    code,
                    success: false,
                    trackingNumber: found.trackingNumber,
                    message: shipmentEvent_constant_1.ShipmentEventMessages.DUPLICATE_SHIPMENT,
                });
                continue;
            }
            handledShipments.add(found.id);
            const updated = await shipment_services_1.ShipmentServices.updateShipmentStatus(found.id, statusPayload, actor);
            results.push({
                code,
                success: true,
                shipmentId: updated.shipment.id,
                trackingNumber: updated.shipment.trackingNumber,
                status: updated.shipment.status,
            });
        }
        catch (error) {
            results.push({
                code,
                success: false,
                message: error?.message || "Failed",
            });
        }
    }
    const succeeded = results.filter((item) => item.success).length;
    return {
        summary: {
            total: results.length,
            succeeded,
            failed: results.length - succeeded,
        },
        results,
    };
};
exports.ShipmentEventServices = {
    createShipmentEvent,
    getAllShipmentEvents,
    getShipmentEventById,
    updateShipmentEvent,
    scanShipment,
    bulkScan,
};
