"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomerMessages = exports.CUSTOMER_SEQUENCE_KEY = exports.CUSTOMER_NULLABLE_FIELDS = exports.CUSTOMER_UPDATABLE_FIELDS = exports.CUSTOMER_SORTABLE_FIELDS = exports.CUSTOMER_SEARCHABLE_FIELDS = exports.CUSTOMER_FILTERABLE_FIELDS = void 0;
// Query params accepted by GET /customers (besides pagination options)
exports.CUSTOMER_FILTERABLE_FIELDS = [
    "searchTerm",
    "country",
    "city",
    "isFrequent",
    "isActive",
];
exports.CUSTOMER_SEARCHABLE_FIELDS = [
    "name",
    "companyName",
    "phone",
    "whatsapp",
    "email",
    "customerNumber",
    "city",
];
exports.CUSTOMER_SORTABLE_FIELDS = [
    "createdAt",
    "updatedAt",
    "name",
    "customerNumber",
    "city",
    "country",
];
// customerNumber and userId (portal login) are never updated from here
exports.CUSTOMER_UPDATABLE_FIELDS = [
    "name",
    "companyName",
    "phone",
    "whatsapp",
    "email",
    "country",
    "city",
    "address",
    "notes",
    "isFrequent",
    "isActive",
];
// Optional text columns: empty string is stored as null
exports.CUSTOMER_NULLABLE_FIELDS = [
    "companyName",
    "whatsapp",
    "email",
    "country",
    "city",
    "address",
    "notes",
];
// Key of the shared Sequence row used for customer numbers
exports.CUSTOMER_SEQUENCE_KEY = "customer-number";
exports.CustomerMessages = {
    CREATED: "Customer created successfully",
    RETRIEVED_ALL: "Customers retrieved successfully",
    RETRIEVED: "Customer retrieved successfully",
    SHIPMENTS_RETRIEVED: "Customer shipment history retrieved successfully",
    UPDATED: "Customer updated successfully",
    DELETED: "Customer deleted successfully",
    NOT_FOUND: "Customer not found",
    IN_USE: "This customer already has shipments, invoices or a portal account and cannot be deleted. Deactivate the customer instead.",
};
