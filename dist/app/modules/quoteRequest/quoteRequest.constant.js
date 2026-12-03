"use strict";
// =====================================================================
// Quote requests ("Obtenez une cotation") sent from the public website.
// =====================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuoteRequestMessages = exports.CUSTOMER_SEQUENCE_KEY = exports.DUPLICATE_WINDOW_MS = exports.MAX_QUOTES_PER_IP_PER_DAY = exports.QUOTE_PREFIX = exports.QUOTE_SEQUENCE_KEY = exports.QUOTE_SORTABLE_FIELDS = exports.QUOTE_SEARCHABLE_FIELDS = exports.QUOTE_FILTERABLE_FIELDS = exports.QUOTE_SERVICE_LABEL = exports.QUOTE_SERVICES = exports.CLOSED_STATUSES = exports.OPEN_STATUSES = exports.QUOTE_STATUSES = void 0;
exports.QUOTE_STATUSES = [
    "NEW",
    "CONTACTED",
    "QUOTED",
    "WON",
    "LOST",
    "SPAM",
];
// open = still needs work; closed = finished
exports.OPEN_STATUSES = ["NEW", "CONTACTED", "QUOTED"];
exports.CLOSED_STATUSES = ["WON", "LOST", "SPAM"];
exports.QUOTE_SERVICES = [
    "AIR",
    "SEA",
    "ROAD",
    "CUSTOMS",
    "LOGISTICS",
    "PURCHASE",
    "OTHER",
];
exports.QUOTE_SERVICE_LABEL = {
    AIR: { EN: "Air Cargo", FR: "Air Cargo" },
    SEA: { EN: "Sea Groupage", FR: "Groupage Maritime" },
    ROAD: { EN: "Road Transport", FR: "Transport Routier" },
    CUSTOMS: { EN: "Transit & Customs", FR: "Transit – Douane" },
    LOGISTICS: { EN: "Logistics / Warehousing", FR: "Logistique / Entreposage" },
    PURCHASE: { EN: "Purchasing Center", FR: "Centrale d'Achat" },
    OTHER: { EN: "Other", FR: "Autre" },
};
exports.QUOTE_FILTERABLE_FIELDS = [
    "searchTerm",
    "status",
    "service",
    "assignedToId",
    "mine",
    "open",
    "fromDate",
    "toDate",
];
exports.QUOTE_SEARCHABLE_FIELDS = [
    "quoteNumber",
    "name",
    "companyName",
    "email",
    "phone",
    "origin",
    "destination",
    "goodsDescription",
];
exports.QUOTE_SORTABLE_FIELDS = [
    "createdAt",
    "updatedAt",
    "status",
    "quoteNumber",
    "name",
];
// Sequence row + prefix for DEV-000001 ("devis")
exports.QUOTE_SEQUENCE_KEY = "quote-number";
exports.QUOTE_PREFIX = "DEV";
// Same IP: more requests than this in 24 hours are quietly ignored
exports.MAX_QUOTES_PER_IP_PER_DAY = 10;
// Same phone + service again within this time = the same request (double click, refresh)
exports.DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
// MUST be the key the customer module uses for customer numbers
exports.CUSTOMER_SEQUENCE_KEY = "customer-number";
exports.QuoteRequestMessages = {
    SUBMITTED_EN: "Thank you! We received your request and will contact you shortly.",
    SUBMITTED_FR: "Merci ! Nous avons bien reçu votre demande et vous recontacterons rapidement.",
    RETRIEVED_ALL: "Quote requests retrieved successfully",
    RETRIEVED: "Quote request retrieved successfully",
    STATS: "Quote request statistics retrieved successfully",
    UPDATED: "Quote request updated successfully",
    CONVERTED: "Customer created from the quote request",
    LINKED: "Quote request linked to the customer",
    DELETED: "Quote request deleted successfully",
    NOT_FOUND: "Quote request not found",
    ALREADY_CUSTOMER: "This quote request is already linked to a customer",
    ASSIGNEE_INVALID: "Assign the request to an active staff member",
    CUSTOMER_NOT_FOUND: "Customer not found",
};
