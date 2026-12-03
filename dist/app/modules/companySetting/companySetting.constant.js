"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompanySettingMessages = exports.DEFAULT_COMPANY_SETTING = exports.COMPANY_SETTING_PUBLIC_SELECT = exports.COMPANY_SETTING_UPPERCASE_FIELDS = exports.COMPANY_SETTING_NULLABLE_FIELDS = exports.COMPANY_SETTING_UPDATABLE_FIELDS = exports.COMPANY_SETTING_ID = void 0;
// Company settings is a single-row table (id = "default")
exports.COMPANY_SETTING_ID = "default";
exports.COMPANY_SETTING_UPDATABLE_FIELDS = [
    "companyName",
    "logoUrl",
    "email",
    "phone",
    "address",
    "website",
    "defaultCurrency",
    "trackingPrefix",
    "invoicePrefix",
    "paymentPrefix",
    "customerPrefix",
    "trackingTitle",
    "trackingSubtitle",
    "trackingPrimaryColor",
    "trackingFooterText",
    "retentionDays",
];
// Optional text columns: empty string is stored as null
exports.COMPANY_SETTING_NULLABLE_FIELDS = [
    "logoUrl",
    "email",
    "phone",
    "address",
    "website",
    "trackingTitle",
    "trackingSubtitle",
    "trackingPrimaryColor",
    "trackingFooterText",
];
// Prefixes are stored uppercase
exports.COMPANY_SETTING_UPPERCASE_FIELDS = [
    "defaultCurrency",
    "trackingPrefix",
    "invoicePrefix",
    "paymentPrefix",
    "customerPrefix",
];
// Only these fields are returned by the public (no login) endpoint
exports.COMPANY_SETTING_PUBLIC_SELECT = {
    companyName: true,
    logoUrl: true,
    email: true,
    phone: true,
    website: true,
    trackingTitle: true,
    trackingSubtitle: true,
    trackingPrimaryColor: true,
    trackingFooterText: true,
};
exports.DEFAULT_COMPANY_SETTING = {
    companyName: "Always in Logistics",
    defaultCurrency: "USD",
    trackingPrefix: "AIL",
    invoicePrefix: "INV",
    paymentPrefix: "PAY",
    customerPrefix: "CUS",
    trackingTitle: "Track your shipment",
    trackingSubtitle: "Enter your tracking number to see the latest status.",
};
exports.CompanySettingMessages = {
    RETRIEVED: "Company settings retrieved successfully",
    PUBLIC_RETRIEVED: "Company branding retrieved successfully",
    UPDATED: "Company settings updated successfully",
};
