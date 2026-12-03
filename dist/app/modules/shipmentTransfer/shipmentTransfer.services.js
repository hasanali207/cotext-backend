"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShipmentTransferServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const shipment_constant_1 = require("../shipment/shipment.constant");
const shipment_helpers_1 = require("../shipment/shipment.helpers");
const shipmentTransfer_constant_1 = require("./shipmentTransfer.constant");
// ===============================
// SHARED SELECTS
// ===============================
const branchSelect = { select: { id: true, code: true, name: true, city: true } };
const userSelect = { select: { id: true, name: true } };
const listInclude = {
    shipment: {
        select: {
            id: true,
            trackingNumber: true,
            status: true,
            recordStatus: true,
            packageCount: true,
            totalWeight: true,
            originCity: true,
            destinationCity: true,
            destinationBranchId: true,
            currentBranchId: true,
        },
    },
    fromBranch: branchSelect,
    toBranch: branchSelect,
    dispatchedBy: userSelect,
    receivedBy: userSelect,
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
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentTransfer_constant_1.TransferMessages.FUTURE_TIME);
    }
};
// Branch staff belong to one branch; everyone else returns null
const getUserBranchId = async (actor) => {
    if (actor.role !== client_1.UserRole.BRANCH_STAFF)
        return null;
    const user = await prisma_1.default.user.findUnique({
        where: { id: actor.id },
        select: { branchId: true },
    });
    return user?.branchId ?? null;
};
// Branch staff only see transfers leaving from / coming to their branch (or ones they sent)
const getTransferScope = async (actor) => {
    if (actor.role !== client_1.UserRole.BRANCH_STAFF)
        return {};
    const branchId = await getUserBranchId(actor);
    if (!branchId)
        return { dispatchedById: actor.id };
    return {
        OR: [{ fromBranchId: branchId }, { toBranchId: branchId }, { dispatchedById: actor.id }],
    };
};
const assertBranch = async (tx, id) => {
    const branch = await tx.branch.findUnique({
        where: { id },
        select: { id: true, name: true, city: true, isActive: true },
    });
    if (!branch) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, shipmentTransfer_constant_1.TransferMessages.BRANCH_NOT_FOUND);
    }
    if (!branch.isActive) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentTransfer_constant_1.TransferMessages.BRANCH_INACTIVE);
    }
    return branch;
};
const findAccessibleTransfer = async (tx, id, actor) => {
    const scope = await getTransferScope(actor);
    const transfer = await tx.shipmentTransfer.findFirst({
        where: { AND: [{ id }, scope] },
        include: {
            shipment: {
                select: {
                    id: true,
                    trackingNumber: true,
                    status: true,
                    recordStatus: true,
                    destinationBranchId: true,
                    currentBranchId: true,
                },
            },
            fromBranch: { select: { id: true, name: true, city: true } },
            toBranch: { select: { id: true, name: true, city: true } },
        },
    });
    if (!transfer) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, shipmentTransfer_constant_1.TransferMessages.NOT_FOUND);
    }
    return transfer;
};
// ===============================
// CREATE (dispatch a shipment to another branch)
// - the shipment moves to DISPATCHED (if it was earlier in the flow)
// - package storage locations are cleared (the packages left the branch)
// - currentBranchId stays at the sending branch until the transfer is received
// ===============================
const createTransfer = async (payload, actor) => {
    const dispatchedAt = payload.dispatchedAt ? new Date(payload.dispatchedAt) : new Date();
    assertNotFuture(dispatchedAt);
    const shipmentScope = await (0, shipment_helpers_1.getActorScope)(actor);
    const userBranchId = await getUserBranchId(actor);
    return prisma_1.default.$transaction(async (tx) => {
        const shipment = await tx.shipment.findFirst({
            where: { AND: [{ id: payload.shipmentId }, shipmentScope] },
            select: {
                id: true,
                trackingNumber: true,
                status: true,
                recordStatus: true,
                currentBranchId: true,
            },
        });
        if (!shipment) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, shipmentTransfer_constant_1.TransferMessages.SHIPMENT_NOT_FOUND);
        }
        if (shipment.recordStatus !== client_1.ShipmentRecordStatus.BOOKED &&
            shipment.recordStatus !== client_1.ShipmentRecordStatus.CONFIRMED) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentTransfer_constant_1.TransferMessages.NOT_BOOKED);
        }
        if (shipmentTransfer_constant_1.TRANSFER_BLOCKED_STATUSES.includes(shipment.status)) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentTransfer_constant_1.TransferMessages.STATUS_BLOCKED);
        }
        const open = await tx.shipmentTransfer.findFirst({
            where: { shipmentId: shipment.id, status: client_1.TransferStatus.DISPATCHED },
            select: { id: true },
        });
        if (open) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, shipmentTransfer_constant_1.TransferMessages.ALREADY_OPEN);
        }
        const fromBranchId = payload.fromBranchId ?? shipment.currentBranchId;
        if (!fromBranchId) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentTransfer_constant_1.TransferMessages.NO_CURRENT_BRANCH);
        }
        if (shipment.currentBranchId && fromBranchId !== shipment.currentBranchId) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentTransfer_constant_1.TransferMessages.WRONG_FROM_BRANCH);
        }
        if (actor.role === client_1.UserRole.BRANCH_STAFF && userBranchId !== fromBranchId) {
            throw new ApiErrors_1.default(http_status_1.default.FORBIDDEN, shipmentTransfer_constant_1.TransferMessages.NOT_YOUR_BRANCH_DISPATCH);
        }
        if (fromBranchId === payload.toBranchId) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentTransfer_constant_1.TransferMessages.SAME_BRANCH);
        }
        const fromBranch = await assertBranch(tx, fromBranchId);
        const toBranch = await assertBranch(tx, payload.toBranchId);
        const reference = toNullable(payload.reference);
        const transfer = await tx.shipmentTransfer.create({
            data: {
                shipmentId: shipment.id,
                fromBranchId: fromBranch.id,
                toBranchId: toBranch.id,
                status: client_1.TransferStatus.DISPATCHED,
                reference,
                notes: toNullable(payload.notes),
                dispatchedAt,
                dispatchedById: actor.id,
            },
        });
        // forward-only: only move to DISPATCHED when the shipment was earlier in the flow
        const currentIndex = shipment_constant_1.FLOW_STATUSES.indexOf(shipment.status);
        const dispatchIndex = shipment_constant_1.FLOW_STATUSES.indexOf(client_1.ShipmentStatus.DISPATCHED);
        const newStatus = currentIndex !== -1 && currentIndex < dispatchIndex
            ? client_1.ShipmentStatus.DISPATCHED
            : shipment.status;
        await tx.shipment.update({
            where: { id: shipment.id },
            data: {
                status: newStatus,
                currentBranchId: shipment.currentBranchId ?? fromBranch.id,
            },
        });
        await tx.shipmentEvent.create({
            data: {
                shipmentId: shipment.id,
                status: newStatus,
                branchId: fromBranch.id,
                location: `Dispatched to ${toBranch.name}`,
                notes: reference ? `Transfer reference: ${reference}` : null,
                publicNote: `Dispatched to ${toBranch.city}`,
                isPublic: true,
                eventTime: dispatchedAt,
                createdById: actor.id,
            },
        });
        // the packages left the branch, so they are no longer on a shelf there
        await tx.package.updateMany({
            where: { shipmentId: shipment.id },
            data: { locationId: null },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DISPATCH",
                entity: "ShipmentTransfer",
                entityId: transfer.id,
                newData: {
                    shipmentId: shipment.id,
                    trackingNumber: shipment.trackingNumber,
                    fromBranchId: fromBranch.id,
                    toBranchId: toBranch.id,
                    reference,
                },
            },
        });
        return tx.shipmentTransfer.findUniqueOrThrow({
            where: { id: transfer.id },
            include: listInclude,
        });
    });
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllTransfers = async (params, options, actor) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, shipmentId, fromBranchId, toBranchId, status, direction, from, to } = params;
    const scope = await getTransferScope(actor);
    const userBranchId = await getUserBranchId(actor);
    const conditions = [scope];
    if (searchTerm) {
        const contains = { contains: searchTerm, mode: "insensitive" };
        conditions.push({
            OR: [
                { reference: contains },
                { notes: contains },
                { shipment: { trackingNumber: contains } },
                { fromBranch: { name: contains } },
                { toBranch: { name: contains } },
            ],
        });
    }
    conditions.push({
        ...(shipmentId && { shipmentId }),
        ...(fromBranchId && { fromBranchId }),
        ...(toBranchId && { toBranchId }),
        ...(status && { status }),
        // incoming / outgoing is relative to the branch of the signed-in branch staff
        ...(direction === "incoming" && userBranchId ? { toBranchId: userBranchId } : {}),
        ...(direction === "outgoing" && userBranchId ? { fromBranchId: userBranchId } : {}),
        ...((from || to) && {
            dispatchedAt: {
                ...(from && { gte: new Date(from) }),
                ...(to && { lte: new Date(to) }),
            },
        }),
    });
    const where = { AND: conditions };
    const orderBy = sortBy && sortOrder && shipmentTransfer_constant_1.TRANSFER_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { dispatchedAt: "desc" };
    const [data, total] = await Promise.all([
        prisma_1.default.shipmentTransfer.findMany({ where, skip, take: limit, orderBy, include: listInclude }),
        prisma_1.default.shipmentTransfer.count({ where }),
    ]);
    return {
        meta: { page, limit, total },
        data,
    };
};
// ===============================
// GET BY ID
// ===============================
const getTransferById = async (id, actor) => {
    const scope = await getTransferScope(actor);
    const transfer = await prisma_1.default.shipmentTransfer.findFirst({
        where: { AND: [{ id }, scope] },
        include: listInclude,
    });
    if (!transfer) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, shipmentTransfer_constant_1.TransferMessages.NOT_FOUND);
    }
    return transfer;
};
// ===============================
// UPDATE (reference and notes, while the transfer is on the way)
// ===============================
const updateTransfer = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessibleTransfer(tx, id, actor);
        if (old.status !== client_1.TransferStatus.DISPATCHED) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentTransfer_constant_1.TransferMessages.ONLY_ON_THE_WAY);
        }
        const data = {};
        for (const key of shipmentTransfer_constant_1.TRANSFER_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            data[key] =
                typeof value === "string" && shipmentTransfer_constant_1.TRANSFER_NULLABLE_FIELDS.includes(key)
                    ? toNullable(value)
                    : value;
        }
        const updated = await tx.shipmentTransfer.update({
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
                entity: "ShipmentTransfer",
                entityId: id,
                oldData: oldData,
                newData: data,
            },
        });
        return updated;
    });
};
// ===============================
// RECEIVE (the receiving branch confirms arrival)
// - currentBranchId becomes the receiving branch
// - final destination branch -> ARRIVED_AT_DESTINATION, a hub on the way -> IN_TRANSIT
//   (the status never moves backwards)
// ===============================
const receiveTransfer = async (id, payload, actor) => {
    const receivedAt = payload.receivedAt ? new Date(payload.receivedAt) : new Date();
    assertNotFuture(receivedAt);
    const userBranchId = await getUserBranchId(actor);
    return prisma_1.default.$transaction(async (tx) => {
        const transfer = await findAccessibleTransfer(tx, id, actor);
        if (transfer.status !== client_1.TransferStatus.DISPATCHED) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentTransfer_constant_1.TransferMessages.ONLY_ON_THE_WAY);
        }
        if (actor.role === client_1.UserRole.BRANCH_STAFF && userBranchId !== transfer.toBranchId) {
            throw new ApiErrors_1.default(http_status_1.default.FORBIDDEN, shipmentTransfer_constant_1.TransferMessages.NOT_YOUR_BRANCH_RECEIVE);
        }
        if (receivedAt.getTime() < transfer.dispatchedAt.getTime()) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Received time cannot be before the dispatch time");
        }
        const atFinalDestination = transfer.toBranchId === transfer.shipment.destinationBranchId;
        const target = atFinalDestination
            ? client_1.ShipmentStatus.ARRIVED_AT_DESTINATION
            : client_1.ShipmentStatus.IN_TRANSIT;
        const currentIndex = shipment_constant_1.FLOW_STATUSES.indexOf(transfer.shipment.status);
        const targetIndex = shipment_constant_1.FLOW_STATUSES.indexOf(target);
        // exception statuses (delayed, damaged...) are kept: staff change them by hand
        const newStatus = currentIndex !== -1 && targetIndex > currentIndex ? target : transfer.shipment.status;
        await tx.shipmentTransfer.update({
            where: { id },
            data: {
                status: client_1.TransferStatus.RECEIVED,
                receivedAt,
                receivedById: actor.id,
                ...(payload.notes?.trim()
                    ? {
                        notes: [transfer.notes, `Received: ${payload.notes.trim()}`]
                            .filter(Boolean)
                            .join(" | "),
                    }
                    : {}),
            },
        });
        await tx.shipment.update({
            where: { id: transfer.shipmentId },
            data: { status: newStatus, currentBranchId: transfer.toBranchId },
        });
        await tx.shipmentEvent.create({
            data: {
                shipmentId: transfer.shipmentId,
                status: newStatus,
                branchId: transfer.toBranchId,
                location: transfer.toBranch.name,
                notes: toNullable(payload.notes),
                publicNote: atFinalDestination
                    ? "Arrived at destination"
                    : `Arrived at ${transfer.toBranch.name}`,
                isPublic: transfer.shipment.recordStatus !== client_1.ShipmentRecordStatus.CANCELLED,
                eventTime: receivedAt,
                createdById: actor.id,
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "RECEIVE",
                entity: "ShipmentTransfer",
                entityId: id,
                oldData: { status: transfer.status },
                newData: { status: client_1.TransferStatus.RECEIVED, shipmentStatus: newStatus },
            },
        });
        return tx.shipmentTransfer.findUniqueOrThrow({ where: { id }, include: listInclude });
    });
};
// ===============================
// CANCEL (sent by mistake). The shipment status is left as it is;
// a staff-only note is added to its history.
// ===============================
const cancelTransfer = async (id, payload, actor) => {
    const userBranchId = await getUserBranchId(actor);
    return prisma_1.default.$transaction(async (tx) => {
        const transfer = await findAccessibleTransfer(tx, id, actor);
        if (transfer.status !== client_1.TransferStatus.DISPATCHED) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentTransfer_constant_1.TransferMessages.ONLY_ON_THE_WAY);
        }
        if (actor.role === client_1.UserRole.BRANCH_STAFF && userBranchId !== transfer.fromBranchId) {
            throw new ApiErrors_1.default(http_status_1.default.FORBIDDEN, shipmentTransfer_constant_1.TransferMessages.NOT_YOUR_BRANCH_CANCEL);
        }
        const reason = payload.reason.trim();
        await tx.shipmentTransfer.update({
            where: { id },
            data: {
                status: client_1.TransferStatus.CANCELLED,
                notes: [transfer.notes, `Cancelled: ${reason}`].filter(Boolean).join(" | "),
            },
        });
        await tx.shipmentEvent.create({
            data: {
                shipmentId: transfer.shipmentId,
                status: transfer.shipment.status,
                branchId: transfer.fromBranchId,
                notes: `Transfer to ${transfer.toBranch.name} cancelled: ${reason}`,
                isPublic: false,
                createdById: actor.id,
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CANCEL",
                entity: "ShipmentTransfer",
                entityId: id,
                oldData: { status: transfer.status },
                newData: { status: client_1.TransferStatus.CANCELLED },
                reason,
            },
        });
        return tx.shipmentTransfer.findUniqueOrThrow({ where: { id }, include: listInclude });
    });
};
// ===============================
// DELETE (cancelled transfers only, owner / admin)
// ===============================
const deleteTransfer = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const transfer = await findAccessibleTransfer(tx, id, actor);
        if (transfer.status !== client_1.TransferStatus.CANCELLED) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, shipmentTransfer_constant_1.TransferMessages.ONLY_CANCELLED_DELETE);
        }
        await tx.shipmentTransfer.delete({ where: { id } });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DELETE",
                entity: "ShipmentTransfer",
                entityId: id,
                oldData: {
                    shipmentId: transfer.shipmentId,
                    fromBranchId: transfer.fromBranchId,
                    toBranchId: transfer.toBranchId,
                    status: transfer.status,
                },
            },
        });
        return { id, message: shipmentTransfer_constant_1.TransferMessages.DELETED };
    });
};
exports.ShipmentTransferServices = {
    createTransfer,
    getAllTransfers,
    getTransferById,
    updateTransfer,
    receiveTransfer,
    cancelTransfer,
    deleteTransfer,
};
