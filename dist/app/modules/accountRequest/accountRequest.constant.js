"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountRequestMessages = exports.CUSTOMER_SEQUENCE_KEY = exports.MAX_REQUESTS_PER_IP_PER_DAY = exports.US_STATES = exports.MONTHLY_VOLUMES = void 0;
exports.MONTHLY_VOLUMES = ["1-50", "51-200", "201-1000", "1000+"];
// Kept for older forms; the website no longer asks for a US state.
exports.US_STATES = [];
// Same request from the same IP more often than this in 24 hours is quietly ignored
exports.MAX_REQUESTS_PER_IP_PER_DAY = 5;
// Sequence key for customer numbers. MUST be the same key the customer module uses,
// otherwise both will hand out the same numbers. See nextCustomerNumber in the service.
exports.CUSTOMER_SEQUENCE_KEY = "customer-number";
exports.AccountRequestMessages = {
    SUBMITTED: "Thanks! We received your request and will review it within 1 business day. " +
        "Once approved, you will get an email to set your password.",
    RETRIEVED_ALL: "Account requests retrieved successfully",
    RETRIEVED: "Account request retrieved successfully",
    APPROVED: "Request approved",
    REJECTED: "Request rejected",
    NOT_FOUND: "Account request not found",
    NOT_PENDING: "This request has already been reviewed",
    SEVERAL_CUSTOMERS: "Several customers use this email. Choose which one to link from the list.",
    CUSTOMER_EMAIL_DIFFERS: "The chosen customer has a different email address. Update the customer first, or approve as a new customer.",
};
