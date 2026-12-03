"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChargeMessages = exports.LOCKING_INVOICE_STATUSES = exports.AUTO_PRICING_TYPES = exports.CHARGE_NULLABLE_FIELDS = exports.CHARGE_UPDATABLE_FIELDS = exports.CHARGE_SORTABLE_FIELDS = exports.CHARGE_FILTERABLE_FIELDS = void 0;
const client_1 = require("@prisma/client");
// Query params accepted by GET /charges (besides pagination options)
exports.CHARGE_FILTERABLE_FIELDS = ["searchTerm", "shipmentId", "type"];
exports.CHARGE_SORTABLE_FIELDS = ["createdAt", "amount", "type"];
exports.CHARGE_UPDATABLE_FIELDS = ["type", "description", "amount"];
// Optional text columns: empty string is stored as null
exports.CHARGE_NULLABLE_FIELDS = ["description"];
// Replaced when "apply service pricing" runs with replaceExisting
exports.AUTO_PRICING_TYPES = [
    client_1.ChargeType.FREIGHT,
    client_1.ChargeType.HANDLING,
    client_1.ChargeType.INSURANCE,
];
// Once an invoice is issued the charges of that shipment are frozen
exports.LOCKING_INVOICE_STATUSES = [
    client_1.InvoiceStatus.ISSUED,
    client_1.InvoiceStatus.PARTIALLY_PAID,
    client_1.InvoiceStatus.PAID,
];
exports.ChargeMessages = {
    CREATED: "Charge added successfully",
    RETRIEVED_ALL: "Charges retrieved successfully",
    RETRIEVED: "Charge retrieved successfully",
    UPDATED: "Charge updated successfully",
    DELETED: "Charge deleted successfully",
    PRICING_APPLIED: "Service pricing applied successfully",
    NOT_FOUND: "Charge not found",
    SHIPMENT_NOT_FOUND: "Shipment not found",
    SHIPMENT_CANCELLED: "The shipment is cancelled, so its charges cannot change",
    INVOICE_ISSUED: "An invoice was already issued for this shipment. Cancel it (after reversing its payments) before changing charges",
    PRICING_EXISTS: "Freight, handling or insurance charges already exist for this shipment. Use replaceExisting to recalculate them",
    NOTHING_TO_APPLY: "The service pricing gives no charge for this shipment (all amounts are 0). Check the service type pricing and the shipment weight",
};
