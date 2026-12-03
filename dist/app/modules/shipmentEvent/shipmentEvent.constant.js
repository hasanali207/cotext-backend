"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShipmentEventMessages = exports.MAX_BULK_CODES = exports.EVENT_EDIT_WINDOW_MINUTES = exports.SHIPMENT_EVENT_NULLABLE_FIELDS = exports.SHIPMENT_EVENT_UPDATABLE_FIELDS = exports.SHIPMENT_EVENT_SORTABLE_FIELDS = exports.SHIPMENT_EVENT_FILTERABLE_FIELDS = void 0;
// Query params accepted by GET /shipment-events (besides pagination options)
exports.SHIPMENT_EVENT_FILTERABLE_FIELDS = [
    "searchTerm",
    "shipmentId",
    "status",
    "branchId",
    "isPublic",
    "from",
    "to",
];
exports.SHIPMENT_EVENT_SORTABLE_FIELDS = ["eventTime", "createdAt", "status"];
// Status, shipment and time of an event never change (it is the audit trail).
// Only the wording and the visibility can be corrected.
exports.SHIPMENT_EVENT_UPDATABLE_FIELDS = [
    "notes",
    "publicNote",
    "location",
    "isPublic",
];
// Optional text columns: empty string is stored as null
exports.SHIPMENT_EVENT_NULLABLE_FIELDS = [
    "notes",
    "publicNote",
    "location",
];
// Branch staff can correct their own event for this long (typo window)
exports.EVENT_EDIT_WINDOW_MINUTES = 60;
// Most codes in one bulk scan
exports.MAX_BULK_CODES = 100;
exports.ShipmentEventMessages = {
    CREATED: "Tracking note added successfully",
    RETRIEVED_ALL: "Tracking events retrieved successfully",
    RETRIEVED: "Tracking event retrieved successfully",
    UPDATED: "Tracking event updated successfully",
    SCANNED: "Scan recorded successfully",
    BULK_SCANNED: "Bulk scan finished",
    NOT_FOUND: "Tracking event not found",
    SHIPMENT_NOT_FOUND: "Shipment not found",
    BRANCH_NOT_FOUND: "Branch not found",
    BRANCH_INACTIVE: "This branch is inactive",
    DRAFT_SHIPMENT: "A draft shipment has no tracking history. Book it first",
    EMPTY_NOTE: "Add a note, a public note or a location",
    FUTURE_EVENT: "Event time cannot be in the future",
    EDIT_FORBIDDEN: `You can only change your own events, within ${exports.EVENT_EDIT_WINDOW_MINUTES} minutes of creating them`,
    DUPLICATE_SHIPMENT: "Same shipment as an earlier code in this scan",
};
