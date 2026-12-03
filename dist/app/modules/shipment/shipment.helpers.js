"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.viewFor = exports.toCustomerView = exports.assertStatusTransition = exports.getReachedFlowIndex = exports.recalculateShipmentTotals = exports.getActorScope = exports.getLinkedCustomerId = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const shipment_constant_1 = require("./shipment.constant");
const label = (status) => status.replaceAll("_", " ").toLowerCase();
// Matches no row at all (a customer login that is not linked to a customer yet)
const NOTHING = { id: { in: [] } };
// The Customer record a CUSTOMER login belongs to (Customer.userId), or null
const getLinkedCustomerId = async (userId) => {
    const customer = await prisma_1.default.customer.findUnique({
        where: { userId },
        select: { id: true, isActive: true },
    });
    return customer?.isActive ? customer.id : null;
};
exports.getLinkedCustomerId = getLinkedCustomerId;
// Which shipments an actor may see:
// - owner / admin / accountant: everything
// - branch staff: their branch (or ones they created / moved through their branch)
// - delivery staff: shipments with a delivery assigned to them
// - customer: shipments they send or receive (never drafts)
const getActorScope = async (actor) => {
    // owner / admin / accountant: every branch
    if (actor.role === client_1.UserRole.OWNER ||
        actor.role === client_1.UserRole.ADMIN ||
        actor.role === client_1.UserRole.ACCOUNTANT) {
        return {};
    }
    if (actor.role === client_1.UserRole.DELIVERY_STAFF) {
        return { deliveries: { some: { assignedToId: actor.id } } };
    }
    if (actor.role === client_1.UserRole.CUSTOMER) {
        const customerId = await (0, exports.getLinkedCustomerId)(actor.id);
        if (!customerId)
            return NOTHING;
        return {
            AND: [
                { OR: [{ senderId: customerId }, { receiverId: customerId }] },
                { recordStatus: { not: client_1.ShipmentRecordStatus.DRAFT } },
            ],
        };
    }
    if (actor.role !== client_1.UserRole.BRANCH_STAFF)
        return NOTHING;
    const user = await prisma_1.default.user.findUnique({
        where: { id: actor.id },
        select: { branchId: true },
    });
    if (!user?.branchId)
        return { createdById: actor.id };
    return {
        OR: [
            { originBranchId: user.branchId },
            { destinationBranchId: user.branchId },
            { currentBranchId: user.branchId },
            { createdById: actor.id },
            // shipments that were sent to, or received from, this branch
            {
                transfers: {
                    some: {
                        OR: [
                            { fromBranchId: user.branchId },
                            { toBranchId: user.branchId },
                        ],
                    },
                },
            },
        ],
    };
};
exports.getActorScope = getActorScope;
// Package count and total weight always follow the package rows (when there are any).
// The Package module calls this after every add / edit / delete.
const recalculateShipmentTotals = async (tx, shipmentId) => {
    const aggregate = await tx.package.aggregate({
        where: { shipmentId },
        _count: { _all: true },
        _sum: { weight: true },
    });
    if (aggregate._count._all === 0)
        return;
    await tx.shipment.update({
        where: { id: shipmentId },
        data: {
            packageCount: aggregate._count._all,
            totalWeight: aggregate._sum.weight ?? 0,
        },
    });
};
exports.recalculateShipmentTotals = recalculateShipmentTotals;
// Highest step of the normal flow a shipment has ever reached
const getReachedFlowIndex = (statuses) => statuses.reduce((max, status) => Math.max(max, shipment_constant_1.FLOW_STATUSES.indexOf(status)), 0);
exports.getReachedFlowIndex = getReachedFlowIndex;
// Rules:
// - finished shipments (delivered / cancelled / returned / lost) cannot change
// - exceptions can be set from any open status
// - the normal flow only moves forward (skipping steps is allowed)
// - after an exception the flow resumes at, or after, the furthest step reached
const assertStatusTransition = (current, target, reachedFlowIndex) => {
    if (shipment_constant_1.TERMINAL_STATUSES.includes(current)) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, `This shipment is already ${label(current)} and its status cannot change`);
    }
    if (current === target) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, `The shipment is already ${label(current)}`);
    }
    const targetIndex = shipment_constant_1.FLOW_STATUSES.indexOf(target);
    // exception status: allowed from any open status
    if (targetIndex === -1)
        return;
    const currentIndex = shipment_constant_1.FLOW_STATUSES.indexOf(current);
    if (currentIndex !== -1) {
        if (targetIndex < currentIndex) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, `A shipment cannot go back from ${label(current)} to ${label(target)}`);
        }
        return;
    }
    // currently in an exception status
    if (targetIndex < reachedFlowIndex) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, `The shipment already reached ${label(shipment_constant_1.FLOW_STATUSES[reachedFlowIndex])}, it cannot resume at ${label(target)}`);
    }
};
exports.assertStatusTransition = assertStatusTransition;
// ===============================
// CUSTOMER VIEW
// What a customer may see of a shipment: no internal notes, no staff names,
// only the tracking events marked public (with their public note).
// ===============================
const INTERNAL_SHIPMENT_FIELDS = [
    "internalNotes",
    "idempotencyKey",
    "createdById",
    "createdBy",
];
const toCustomerView = (shipment) => {
    const view = { ...shipment };
    for (const field of INTERNAL_SHIPMENT_FIELDS)
        delete view[field];
    if (Array.isArray(view.events)) {
        view.events = view.events
            .filter((event) => event.isPublic)
            .map((event) => ({
            id: event.id,
            status: event.status,
            location: event.location,
            publicNote: event.publicNote,
            eventTime: event.eventTime,
            branch: event.branch ? { name: event.branch.name } : null,
        }));
    }
    if (view._count?.events !== undefined && Array.isArray(view.events)) {
        view._count = { ...view._count, events: view.events.length };
    }
    return view;
};
exports.toCustomerView = toCustomerView;
const viewFor = (actor, shipment) => (actor.role === client_1.UserRole.CUSTOMER ? (0, exports.toCustomerView)(shipment) : shipment);
exports.viewFor = viewFor;
