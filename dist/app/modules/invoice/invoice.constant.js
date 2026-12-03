"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceMessages = exports.INVOICE_SEQUENCE_KEY = exports.UNPAID_INVOICE_STATUSES = exports.INVOICE_NULLABLE_FIELDS = exports.INVOICE_SORTABLE_FIELDS = exports.INVOICE_FILTERABLE_FIELDS = void 0;
const client_1 = require("@prisma/client");
// Query params accepted by GET /invoices (besides pagination options)
exports.INVOICE_FILTERABLE_FIELDS = [
    "searchTerm",
    "status",
    "customerId",
    "shipmentId",
    "from",
    "to",
    "overdue",
];
exports.INVOICE_SORTABLE_FIELDS = [
    "createdAt",
    "issueDate",
    "dueDate",
    "invoiceNumber",
    "total",
    "paidAmount",
    "status",
];
// Optional text columns: empty string is stored as null
exports.INVOICE_NULLABLE_FIELDS = ["notes"];
// An invoice that still expects money
exports.UNPAID_INVOICE_STATUSES = [
    client_1.InvoiceStatus.ISSUED,
    client_1.InvoiceStatus.PARTIALLY_PAID,
];
exports.INVOICE_SEQUENCE_KEY = "invoice-number";
exports.InvoiceMessages = {
    CREATED: "Invoice created successfully",
    RETRIEVED_ALL: "Invoices retrieved successfully",
    RETRIEVED: "Invoice retrieved successfully",
    UPDATED: "Invoice updated successfully",
    ISSUED: "Invoice issued successfully",
    CANCELLED: "Invoice cancelled successfully",
    DELETED: "Invoice deleted successfully",
    NOT_FOUND: "Invoice not found",
    SHIPMENT_NOT_FOUND: "Shipment not found",
    SHIPMENT_CANCELLED: "The shipment is cancelled and cannot be invoiced",
    CUSTOMER_NOT_FOUND: "Customer not found",
    CUSTOMER_NOT_PARTY: "The invoice can only be addressed to the sender or the receiver of the shipment",
    ALREADY_INVOICED: "This shipment already has an invoice. Cancel it first to create a new one",
    NO_ITEMS: "There is nothing to invoice. Add charges to the shipment (or apply the service pricing), or send items",
    DISCOUNT_TOO_HIGH: "The discount cannot be more than the subtotal",
    ONLY_DRAFT_EDIT: "Only a draft invoice can be edited",
    ONLY_DRAFT_ISSUE: "Only a draft invoice can be issued",
    ONLY_OPEN_CANCEL: "Only a draft or an issued invoice that has no payments can be cancelled",
    HAS_PAYMENTS: "This invoice has payments. Reverse them before cancelling the invoice",
    ONLY_DRAFT_DELETE: "Only a draft invoice without payments can be deleted. Cancel it instead",
    TOTAL_BELOW_PAID: "The new total cannot be lower than the amount already paid",
};
