"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatusSettingMessages = exports.DEFAULT_STATUS_SETTINGS = exports.STATUS_SETTING_NULLABLE_FIELDS = exports.STATUS_SETTING_UPDATABLE_FIELDS = exports.STATUS_SETTING_SEARCHABLE_FIELDS = exports.STATUS_SETTING_FILTERABLE_FIELDS = void 0;
const client_1 = require("@prisma/client");
// Query params accepted by GET /status-settings
exports.STATUS_SETTING_FILTERABLE_FIELDS = [
    "searchTerm",
    "isActive",
    "isException",
];
exports.STATUS_SETTING_SEARCHABLE_FIELDS = [
    "label",
    "publicLabel",
    "description",
];
// status and isException are fixed by the system and are not editable
exports.STATUS_SETTING_UPDATABLE_FIELDS = [
    "label",
    "publicLabel",
    "description",
    "color",
    "sortOrder",
    "isPublicVisible",
    "isActive",
    "notifyCustomer",
];
// Optional text columns: empty string is stored as null
exports.STATUS_SETTING_NULLABLE_FIELDS = [
    "publicLabel",
    "description",
    "color",
];
// Created automatically the first time the settings are opened.
// "Reset" restores a status back to these values.
exports.DEFAULT_STATUS_SETTINGS = [
    // Normal flow
    { status: client_1.ShipmentStatus.BOOKED, label: "Booked", publicLabel: "Booked", color: "#6B7280", sortOrder: 1, isException: false, notifyCustomer: true },
    { status: client_1.ShipmentStatus.RECEIVED, label: "Received", publicLabel: "Received at origin", color: "#3B82F6", sortOrder: 2, isException: false, notifyCustomer: false },
    { status: client_1.ShipmentStatus.PROCESSING, label: "Processing", publicLabel: "Processing", color: "#6366F1", sortOrder: 3, isException: false, notifyCustomer: false },
    { status: client_1.ShipmentStatus.DISPATCHED, label: "Dispatched", publicLabel: "Dispatched", color: "#8B5CF6", sortOrder: 4, isException: false, notifyCustomer: true },
    { status: client_1.ShipmentStatus.IN_TRANSIT, label: "In Transit", publicLabel: "In transit", color: "#0EA5E9", sortOrder: 5, isException: false, notifyCustomer: false },
    { status: client_1.ShipmentStatus.ARRIVED_AT_DESTINATION, label: "Arrived at Destination", publicLabel: "Arrived at destination", color: "#14B8A6", sortOrder: 6, isException: false, notifyCustomer: true },
    { status: client_1.ShipmentStatus.OUT_FOR_DELIVERY, label: "Out for Delivery", publicLabel: "Out for delivery", color: "#F59E0B", sortOrder: 7, isException: false, notifyCustomer: true },
    { status: client_1.ShipmentStatus.DELIVERED, label: "Delivered", publicLabel: "Delivered", color: "#22C55E", sortOrder: 8, isException: false, notifyCustomer: true },
    // Exceptions
    { status: client_1.ShipmentStatus.ON_HOLD, label: "On Hold", publicLabel: "On hold", color: "#F97316", sortOrder: 9, isException: true, notifyCustomer: false },
    { status: client_1.ShipmentStatus.DELAYED, label: "Delayed", publicLabel: "Delayed", color: "#EAB308", sortOrder: 10, isException: true, notifyCustomer: false },
    { status: client_1.ShipmentStatus.FAILED_DELIVERY, label: "Failed Delivery", publicLabel: "Delivery attempt failed", color: "#EF4444", sortOrder: 11, isException: true, notifyCustomer: false },
    { status: client_1.ShipmentStatus.DAMAGED, label: "Damaged", publicLabel: "Damaged", color: "#DC2626", sortOrder: 12, isException: true, notifyCustomer: false },
    { status: client_1.ShipmentStatus.LOST, label: "Lost", publicLabel: "Lost", color: "#991B1B", sortOrder: 13, isException: true, notifyCustomer: false },
    { status: client_1.ShipmentStatus.RETURNED, label: "Returned", publicLabel: "Returned to sender", color: "#64748B", sortOrder: 14, isException: true, notifyCustomer: false },
    { status: client_1.ShipmentStatus.CANCELLED, label: "Cancelled", publicLabel: "Cancelled", color: "#475569", sortOrder: 15, isException: true, notifyCustomer: false },
];
exports.StatusSettingMessages = {
    RETRIEVED_ALL: "Status settings retrieved successfully",
    RETRIEVED: "Status setting retrieved successfully",
    PUBLIC_RETRIEVED: "Status flow retrieved successfully",
    UPDATED: "Status setting updated successfully",
    RESET: "Status setting reset to default successfully",
    NOT_FOUND: "Status setting not found",
};
