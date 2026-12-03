"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeliveryMessages = exports.DELIVERY_SEQUENCE_KEY = exports.DELIVERY_ALLOWED_SHIPMENT_STATUSES = exports.OPEN_DELIVERY_STATUSES = exports.DELIVERY_NULLABLE_FIELDS = exports.DELIVERY_UPDATABLE_FIELDS = exports.DELIVERY_SORTABLE_FIELDS = exports.DELIVERY_FILTERABLE_FIELDS = void 0;
const client_1 = require("@prisma/client");
// Query params accepted by GET /deliveries (besides pagination options)
exports.DELIVERY_FILTERABLE_FIELDS = [
    "searchTerm",
    "shipmentId",
    "status",
    "assignedToId",
    "from",
    "to",
];
exports.DELIVERY_SORTABLE_FIELDS = [
    "createdAt",
    "plannedDate",
    "completedAt",
    "deliveryNumber",
    "status",
];
exports.DELIVERY_UPDATABLE_FIELDS = [
    "assignedToId",
    "partnerName",
    "vehicle",
    "plannedDate",
    "notes",
];
// Optional columns: empty string / null is stored as null
exports.DELIVERY_NULLABLE_FIELDS = [
    "assignedToId",
    "partnerName",
    "vehicle",
    "plannedDate",
    "notes",
];
// A delivery that is not finished: only one of these can exist per shipment.
// FAILED stays open because the same delivery is tried again.
exports.OPEN_DELIVERY_STATUSES = [
    client_1.DeliveryStatus.ASSIGNED,
    client_1.DeliveryStatus.OUT_FOR_DELIVERY,
    client_1.DeliveryStatus.FAILED,
];
// A delivery can be assigned once the shipment has been received
exports.DELIVERY_ALLOWED_SHIPMENT_STATUSES = [
    client_1.ShipmentStatus.RECEIVED,
    client_1.ShipmentStatus.PROCESSING,
    client_1.ShipmentStatus.DISPATCHED,
    client_1.ShipmentStatus.IN_TRANSIT,
    client_1.ShipmentStatus.ARRIVED_AT_DESTINATION,
    client_1.ShipmentStatus.OUT_FOR_DELIVERY,
    client_1.ShipmentStatus.FAILED_DELIVERY,
    client_1.ShipmentStatus.DELAYED,
    client_1.ShipmentStatus.DAMAGED,
];
exports.DELIVERY_SEQUENCE_KEY = "delivery-number";
exports.DeliveryMessages = {
    CREATED: "Delivery assigned successfully",
    RETRIEVED_ALL: "Deliveries retrieved successfully",
    RETRIEVED: "Delivery retrieved successfully",
    SUMMARY: "Delivery summary retrieved successfully",
    DRIVERS: "Delivery staff retrieved successfully",
    UPDATED: "Delivery updated successfully",
    STARTED: "Delivery is now out for delivery",
    ATTEMPT_RECORDED: "Delivery attempt recorded successfully",
    CANCELLED: "Delivery cancelled successfully",
    DELETED: "Delivery deleted successfully",
    NOT_FOUND: "Delivery not found",
    SHIPMENT_NOT_FOUND: "Shipment not found",
    NOT_BOOKED: "Only a booked or confirmed shipment can be delivered",
    SHIPMENT_STATUS_BLOCKED: "The shipment must be received first, and cannot be finished, cancelled or on hold",
    ALREADY_OPEN: "This shipment already has a delivery in progress. Finish or cancel it first",
    ASSIGNEE_REQUIRED: "Assign a delivery staff member or enter a delivery partner",
    ASSIGNEE_NOT_FOUND: "Delivery staff member not found",
    ASSIGNEE_INVALID: "The selected user is not an active delivery staff member",
    ONLY_ASSIGNED_START: "Only an assigned or failed delivery can be started",
    ONLY_OUT_ATTEMPT: "Start the delivery before recording an attempt",
    ONLY_EDITABLE: "Only an assigned or failed delivery can be edited",
    ONLY_OPEN_CANCEL: "Only a delivery that is not finished can be cancelled",
    ONLY_DELETABLE: "Only a delivery without attempts that is assigned or cancelled can be deleted",
    FUTURE_TIME: "Time cannot be in the future",
};
