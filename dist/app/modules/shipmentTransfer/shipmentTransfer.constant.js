"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransferMessages = exports.TRANSFER_BLOCKED_STATUSES = exports.TRANSFER_NULLABLE_FIELDS = exports.TRANSFER_UPDATABLE_FIELDS = exports.TRANSFER_SORTABLE_FIELDS = exports.TRANSFER_FILTERABLE_FIELDS = void 0;
const client_1 = require("@prisma/client");
const shipment_constant_1 = require("../shipment/shipment.constant");
// Query params accepted by GET /transfers (besides pagination options)
exports.TRANSFER_FILTERABLE_FIELDS = [
    "searchTerm",
    "shipmentId",
    "fromBranchId",
    "toBranchId",
    "status",
    "direction",
    "from",
    "to",
];
exports.TRANSFER_SORTABLE_FIELDS = [
    "dispatchedAt",
    "receivedAt",
    "createdAt",
    "status",
];
// Only these can still be corrected while the transfer is on the way
exports.TRANSFER_UPDATABLE_FIELDS = ["reference", "notes"];
// Optional text columns: empty string is stored as null
exports.TRANSFER_NULLABLE_FIELDS = ["reference", "notes"];
// A shipment in one of these statuses cannot be sent to another branch
exports.TRANSFER_BLOCKED_STATUSES = [
    ...shipment_constant_1.TERMINAL_STATUSES,
    client_1.ShipmentStatus.ON_HOLD,
    client_1.ShipmentStatus.OUT_FOR_DELIVERY,
    client_1.ShipmentStatus.FAILED_DELIVERY,
];
exports.TransferMessages = {
    CREATED: "Shipment dispatched successfully",
    RETRIEVED_ALL: "Transfers retrieved successfully",
    RETRIEVED: "Transfer retrieved successfully",
    UPDATED: "Transfer updated successfully",
    RECEIVED: "Shipment received successfully",
    CANCELLED: "Transfer cancelled successfully",
    DELETED: "Transfer deleted successfully",
    NOT_FOUND: "Transfer not found",
    SHIPMENT_NOT_FOUND: "Shipment not found",
    BRANCH_NOT_FOUND: "Branch not found",
    BRANCH_INACTIVE: "This branch is inactive",
    NOT_BOOKED: "Only a booked or confirmed shipment can be transferred",
    STATUS_BLOCKED: "A shipment that is finished, on hold, failed or out for delivery cannot be transferred",
    ALREADY_OPEN: "This shipment already has a transfer on its way. Receive or cancel it first",
    NO_CURRENT_BRANCH: "The shipment is not at a branch yet. Choose the branch it is leaving from",
    WRONG_FROM_BRANCH: "The shipment is currently at a different branch",
    SAME_BRANCH: "The destination must be a different branch",
    NOT_YOUR_BRANCH_DISPATCH: "You can only dispatch shipments from your own branch",
    NOT_YOUR_BRANCH_RECEIVE: "Only the receiving branch can receive this transfer",
    NOT_YOUR_BRANCH_CANCEL: "Only the sending branch can cancel this transfer",
    ONLY_ON_THE_WAY: "Only a transfer that is on the way can be changed",
    ONLY_CANCELLED_DELETE: "Only a cancelled transfer can be deleted",
    FUTURE_TIME: "Time cannot be in the future",
};
