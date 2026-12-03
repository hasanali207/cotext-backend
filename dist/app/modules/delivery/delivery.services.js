"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeliveryServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const shipment_helpers_1 = require("../shipment/shipment.helpers");
const delivery_constant_1 = require("./delivery.constant");
// ===============================
// SHARED SELECTS
// ===============================
const shipmentRef = {
    select: {
        id: true,
        trackingNumber: true,
        status: true,
        recordStatus: true,
        currentBranchId: true,
        destinationCity: true,
        deliveryAddress: true,
        packageCount: true,
        totalWeight: true,
        receiver: { select: { id: true, name: true, phone: true } },
    },
};
const driverRef = { select: { id: true, name: true, phone: true } };
const listInclude = {
    shipment: shipmentRef,
    assignedTo: driverRef,
    _count: { select: { attempts: true } },
};
const detailInclude = {
    shipment: shipmentRef,
    assignedTo: driverRef,
    attempts: {
        orderBy: { attemptNumber: "desc" },
        include: { attemptedBy: { select: { id: true, name: true } } },
    },
    _count: { select: { attempts: true } },
};
// ===============================
// SMALL HELPERS
// ===============================
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
const assertNotFuture = (date) => {
    if (date.getTime() > Date.now() + 5 * 60 * 1000) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, delivery_constant_1.DeliveryMessages.FUTURE_TIME);
    }
};
// Delivery staff only see their own deliveries, branch staff those of shipments in
// their branch, owner and admin everything.
const getDeliveryScope = async (actor) => {
    if (actor.role === client_1.UserRole.DELIVERY_STAFF)
        return { assignedToId: actor.id };
    if (actor.role === client_1.UserRole.BRANCH_STAFF)
        return { shipment: await (0, shipment_helpers_1.getActorScope)(actor) };
    return {};
};
const findAccessibleDelivery = async (tx, id, actor) => {
    const scope = await getDeliveryScope(actor);
    const delivery = await tx.delivery.findFirst({
        where: { AND: [{ id }, scope] },
        include: {
            shipment: {
                select: {
                    id: true,
                    trackingNumber: true,
                    status: true,
                    recordStatus: true,
                    currentBranchId: true,
                },
            },
        },
    });
    if (!delivery) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, delivery_constant_1.DeliveryMessages.NOT_FOUND);
    }
    return delivery;
};
// Must be an active user with the DELIVERY_STAFF role
const assertDriver = async (tx, userId) => {
    const user = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true, isActive: true },
    });
    if (!user) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, delivery_constant_1.DeliveryMessages.ASSIGNEE_NOT_FOUND);
    }
    if (user.role !== client_1.UserRole.DELIVERY_STAFF || !user.isActive) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, delivery_constant_1.DeliveryMessages.ASSIGNEE_INVALID);
    }
    return user;
};
const generateDeliveryNumber = async (tx) => {
    const sequence = await tx.sequence.upsert({
        where: { key: delivery_constant_1.DELIVERY_SEQUENCE_KEY },
        update: { lastValue: { increment: 1 } },
        create: { key: delivery_constant_1.DELIVERY_SEQUENCE_KEY, lastValue: 1 },
    });
    return `DEL-${String(sequence.lastValue).padStart(6, "0")}`;
};
// Moves the shipment through the shared status rules and writes its tracking event
const moveShipmentStatus = async (tx, shipment, target, event) => {
    const history = await tx.shipmentEvent.findMany({
        where: { shipmentId: shipment.id },
        select: { status: true },
    });
    (0, shipment_helpers_1.assertStatusTransition)(shipment.status, target, (0, shipment_helpers_1.getReachedFlowIndex)(history.map((item) => item.status)));
    await tx.shipmentEvent.create({
        data: {
            shipmentId: shipment.id,
            status: target,
            branchId: shipment.currentBranchId,
            location: event.location ?? null,
            notes: event.notes ?? null,
            publicNote: event.publicNote ?? null,
            isPublic: true,
            eventTime: event.eventTime,
            createdById: event.actorId,
        },
    });
    await tx.shipment.update({
        where: { id: shipment.id },
        data: {
            status: target,
            ...(target === client_1.ShipmentStatus.DELIVERED ? { deliveredAt: event.eventTime } : {}),
        },
    });
};
// ===============================
// CREATE (assign a delivery)
// ===============================
const createDelivery = async (payload, actor) => {
    const shipmentScope = await (0, shipment_helpers_1.getActorScope)(actor);
    return prisma_1.default.$transaction(async (tx) => {
        const shipment = await tx.shipment.findFirst({
            where: { AND: [{ id: payload.shipmentId }, shipmentScope] },
            select: {
                id: true,
                trackingNumber: true,
                status: true,
                recordStatus: true,
                deliveryAddress: true,
            },
        });
        if (!shipment) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, delivery_constant_1.DeliveryMessages.SHIPMENT_NOT_FOUND);
        }
        if (shipment.recordStatus !== client_1.ShipmentRecordStatus.BOOKED &&
            shipment.recordStatus !== client_1.ShipmentRecordStatus.CONFIRMED) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, delivery_constant_1.DeliveryMessages.NOT_BOOKED);
        }
        if (!delivery_constant_1.DELIVERY_ALLOWED_SHIPMENT_STATUSES.includes(shipment.status)) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, delivery_constant_1.DeliveryMessages.SHIPMENT_STATUS_BLOCKED);
        }
        const open = await tx.delivery.findFirst({
            where: { shipmentId: shipment.id, status: { in: delivery_constant_1.OPEN_DELIVERY_STATUSES } },
            select: { id: true },
        });
        if (open) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, delivery_constant_1.DeliveryMessages.ALREADY_OPEN);
        }
        if (payload.assignedToId) {
            await assertDriver(tx, payload.assignedToId);
        }
        const deliveryNumber = await generateDeliveryNumber(tx);
        const delivery = await tx.delivery.create({
            data: {
                deliveryNumber,
                shipmentId: shipment.id,
                assignedToId: payload.assignedToId ?? null,
                partnerName: toNullable(payload.partnerName),
                vehicle: toNullable(payload.vehicle),
                plannedDate: payload.plannedDate ? new Date(payload.plannedDate) : null,
                notes: toNullable(payload.notes),
                status: client_1.DeliveryStatus.ASSIGNED,
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CREATE",
                entity: "Delivery",
                entityId: delivery.id,
                newData: {
                    deliveryNumber,
                    shipmentId: shipment.id,
                    trackingNumber: shipment.trackingNumber,
                    assignedToId: delivery.assignedToId,
                    partnerName: delivery.partnerName,
                },
            },
        });
        return tx.delivery.findUniqueOrThrow({ where: { id: delivery.id }, include: detailInclude });
    });
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllDeliveries = async (params, options, actor) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, shipmentId, status, assignedToId, from, to } = params;
    const scope = await getDeliveryScope(actor);
    const conditions = [scope];
    if (searchTerm) {
        const contains = { contains: searchTerm, mode: "insensitive" };
        conditions.push({
            OR: [
                { deliveryNumber: contains },
                { partnerName: contains },
                { vehicle: contains },
                { recipientName: contains },
                { shipment: { trackingNumber: contains } },
                { shipment: { deliveryAddress: contains } },
                { shipment: { receiver: { name: contains } } },
                { assignedTo: { name: contains } },
            ],
        });
    }
    conditions.push({
        ...(shipmentId && { shipmentId }),
        ...(status && { status }),
        ...(assignedToId && { assignedToId }),
        ...((from || to) && {
            plannedDate: {
                ...(from && { gte: new Date(from) }),
                ...(to && { lte: new Date(to) }),
            },
        }),
    });
    const where = { AND: conditions };
    const orderBy = sortBy && sortOrder && delivery_constant_1.DELIVERY_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [data, total] = await Promise.all([
        prisma_1.default.delivery.findMany({ where, skip, take: limit, orderBy, include: listInclude }),
        prisma_1.default.delivery.count({ where }),
    ]);
    return {
        meta: { page, limit, total },
        data,
    };
};
// ===============================
// SUMMARY (counts per status, for the dashboard cards)
// ===============================
const getDeliverySummary = async (actor) => {
    const scope = await getDeliveryScope(actor);
    const groups = await prisma_1.default.delivery.groupBy({
        by: ["status"],
        where: scope,
        _count: { _all: true },
    });
    const byStatus = Object.values(client_1.DeliveryStatus).reduce((acc, status) => ({ ...acc, [status]: 0 }), {});
    for (const group of groups) {
        byStatus[group.status] = group._count._all;
    }
    const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
    return { total, byStatus };
};
// ===============================
// DRIVERS (active delivery staff, for the assign dropdown)
// ===============================
const getDrivers = async (params) => {
    const { searchTerm } = params;
    return prisma_1.default.user.findMany({
        where: {
            role: client_1.UserRole.DELIVERY_STAFF,
            isActive: true,
            ...(searchTerm
                ? {
                    OR: [
                        { name: { contains: searchTerm, mode: "insensitive" } },
                        { phone: { contains: searchTerm, mode: "insensitive" } },
                    ],
                }
                : {}),
        },
        select: { id: true, name: true, phone: true, branchId: true },
        orderBy: { name: "asc" },
        take: 100,
    });
};
// ===============================
// GET BY ID
// ===============================
const getDeliveryById = async (id, actor) => {
    const scope = await getDeliveryScope(actor);
    const delivery = await prisma_1.default.delivery.findFirst({
        where: { AND: [{ id }, scope] },
        include: detailInclude,
    });
    if (!delivery) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, delivery_constant_1.DeliveryMessages.NOT_FOUND);
    }
    return delivery;
};
// ===============================
// UPDATE (driver, partner, vehicle, planned date, notes)
// ===============================
const updateDelivery = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessibleDelivery(tx, id, actor);
        if (old.status !== client_1.DeliveryStatus.ASSIGNED && old.status !== client_1.DeliveryStatus.FAILED) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, delivery_constant_1.DeliveryMessages.ONLY_EDITABLE);
        }
        const data = {};
        for (const key of delivery_constant_1.DELIVERY_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            if (value === null) {
                data[key] = null;
            }
            else if (typeof value === "string") {
                data[key] =
                    key === "plannedDate"
                        ? new Date(value)
                        : delivery_constant_1.DELIVERY_NULLABLE_FIELDS.includes(key)
                            ? toNullable(value)
                            : value.trim();
            }
            else {
                data[key] = value;
            }
        }
        // someone (staff or partner) must stay responsible for the delivery
        const nextAssignee = "assignedToId" in data ? data.assignedToId : old.assignedToId;
        const nextPartner = "partnerName" in data ? data.partnerName : old.partnerName;
        if (!nextAssignee && !nextPartner) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, delivery_constant_1.DeliveryMessages.ASSIGNEE_REQUIRED);
        }
        if (typeof data.assignedToId === "string" && data.assignedToId !== old.assignedToId) {
            await assertDriver(tx, data.assignedToId);
        }
        const updated = await tx.delivery.update({
            where: { id },
            data: data,
            include: detailInclude,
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
                entity: "Delivery",
                entityId: id,
                oldData: JSON.parse(JSON.stringify(oldData)),
                newData: JSON.parse(JSON.stringify(data)),
            },
        });
        return updated;
    });
};
// ===============================
// START (out for delivery). Also used to try again after a failed attempt.
// ===============================
const startDelivery = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const delivery = await findAccessibleDelivery(tx, id, actor);
        if (delivery.status !== client_1.DeliveryStatus.ASSIGNED &&
            delivery.status !== client_1.DeliveryStatus.FAILED) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, delivery_constant_1.DeliveryMessages.ONLY_ASSIGNED_START);
        }
        await tx.delivery.update({
            where: { id },
            data: { status: client_1.DeliveryStatus.OUT_FOR_DELIVERY },
        });
        // the shipment may already be out for delivery (first try was started elsewhere)
        if (delivery.shipment.status !== client_1.ShipmentStatus.OUT_FOR_DELIVERY) {
            await moveShipmentStatus(tx, delivery.shipment, client_1.ShipmentStatus.OUT_FOR_DELIVERY, {
                actorId: actor.id,
                eventTime: new Date(),
                publicNote: "Out for delivery",
            });
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "START",
                entity: "Delivery",
                entityId: id,
                oldData: { status: delivery.status },
                newData: { status: client_1.DeliveryStatus.OUT_FOR_DELIVERY },
            },
        });
        return tx.delivery.findUniqueOrThrow({ where: { id }, include: detailInclude });
    });
};
// ===============================
// RECORD ATTEMPT
// SUCCESS: delivery DELIVERED + proof saved, shipment DELIVERED
// FAILED: delivery FAILED (can be started again), shipment FAILED_DELIVERY
// ===============================
const recordAttempt = async (id, payload, actor) => {
    const attemptedAt = payload.attemptedAt ? new Date(payload.attemptedAt) : new Date();
    assertNotFuture(attemptedAt);
    return prisma_1.default.$transaction(async (tx) => {
        const delivery = await findAccessibleDelivery(tx, id, actor);
        if (delivery.status !== client_1.DeliveryStatus.OUT_FOR_DELIVERY) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, delivery_constant_1.DeliveryMessages.ONLY_OUT_ATTEMPT);
        }
        const attemptNumber = (await tx.deliveryAttempt.count({ where: { deliveryId: id } })) + 1;
        const success = payload.status === client_1.AttemptStatus.SUCCESS;
        const recipientName = toNullable(payload.recipientName);
        const signatureUrl = toNullable(payload.signatureUrl);
        const photoUrl = toNullable(payload.photoUrl);
        const notes = toNullable(payload.notes);
        const failureReason = toNullable(payload.failureReason);
        await tx.deliveryAttempt.create({
            data: {
                deliveryId: id,
                attemptNumber,
                status: payload.status,
                failureReason: success ? null : failureReason,
                recipientName,
                signatureUrl,
                photoUrl,
                latitude: payload.latitude ?? null,
                longitude: payload.longitude ?? null,
                notes,
                attemptedAt,
                attemptedById: actor.id,
            },
        });
        if (success) {
            await tx.delivery.update({
                where: { id },
                data: {
                    status: client_1.DeliveryStatus.DELIVERED,
                    completedAt: attemptedAt,
                    recipientName,
                    signatureUrl,
                    photoUrl,
                    latitude: payload.latitude ?? null,
                    longitude: payload.longitude ?? null,
                    ...(notes ? { notes } : {}),
                },
            });
            await moveShipmentStatus(tx, delivery.shipment, client_1.ShipmentStatus.DELIVERED, {
                actorId: actor.id,
                eventTime: attemptedAt,
                publicNote: "Delivered to receiver",
                notes: recipientName ? `Received by ${recipientName}` : null,
            });
        }
        else {
            await tx.delivery.update({
                where: { id },
                data: { status: client_1.DeliveryStatus.FAILED },
            });
            await moveShipmentStatus(tx, delivery.shipment, client_1.ShipmentStatus.FAILED_DELIVERY, {
                actorId: actor.id,
                eventTime: attemptedAt,
                publicNote: "Delivery attempt failed",
                notes: `Attempt ${attemptNumber}: ${failureReason}`,
            });
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: success ? "DELIVERED" : "DELIVERY_FAILED",
                entity: "Delivery",
                entityId: id,
                oldData: { status: delivery.status },
                newData: { status: success ? client_1.DeliveryStatus.DELIVERED : client_1.DeliveryStatus.FAILED, attemptNumber },
                reason: success ? null : failureReason,
            },
        });
        return tx.delivery.findUniqueOrThrow({ where: { id }, include: detailInclude });
    });
};
// ===============================
// CANCEL (the shipment status is left as it is; a staff-only note is added)
// ===============================
const cancelDelivery = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const delivery = await findAccessibleDelivery(tx, id, actor);
        if (!delivery_constant_1.OPEN_DELIVERY_STATUSES.includes(delivery.status)) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, delivery_constant_1.DeliveryMessages.ONLY_OPEN_CANCEL);
        }
        const reason = payload.reason.trim();
        await tx.delivery.update({
            where: { id },
            data: {
                status: client_1.DeliveryStatus.CANCELLED,
                notes: [delivery.notes, `Cancelled: ${reason}`].filter(Boolean).join(" | "),
            },
        });
        await tx.shipmentEvent.create({
            data: {
                shipmentId: delivery.shipmentId,
                status: delivery.shipment.status,
                branchId: delivery.shipment.currentBranchId,
                notes: `Delivery ${delivery.deliveryNumber} cancelled: ${reason}`,
                isPublic: false,
                createdById: actor.id,
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CANCEL",
                entity: "Delivery",
                entityId: id,
                oldData: { status: delivery.status },
                newData: { status: client_1.DeliveryStatus.CANCELLED },
                reason,
            },
        });
        return tx.delivery.findUniqueOrThrow({ where: { id }, include: detailInclude });
    });
};
// ===============================
// DELETE (assigned or cancelled, and never attempted)
// ===============================
const deleteDelivery = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const delivery = await findAccessibleDelivery(tx, id, actor);
        const attempts = await tx.deliveryAttempt.count({ where: { deliveryId: id } });
        if (attempts > 0 ||
            (delivery.status !== client_1.DeliveryStatus.ASSIGNED && delivery.status !== client_1.DeliveryStatus.CANCELLED)) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, delivery_constant_1.DeliveryMessages.ONLY_DELETABLE);
        }
        await tx.delivery.delete({ where: { id } });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DELETE",
                entity: "Delivery",
                entityId: id,
                oldData: {
                    deliveryNumber: delivery.deliveryNumber,
                    shipmentId: delivery.shipmentId,
                    status: delivery.status,
                },
            },
        });
        return { id, message: delivery_constant_1.DeliveryMessages.DELETED };
    });
};
exports.DeliveryServices = {
    createDelivery,
    getAllDeliveries,
    getDeliverySummary,
    getDrivers,
    getDeliveryById,
    updateDelivery,
    startDelivery,
    recordAttempt,
    cancelDelivery,
    deleteDelivery,
};
