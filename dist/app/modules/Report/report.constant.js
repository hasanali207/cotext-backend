"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportMessages = exports.REVENUE_GROUPS = exports.EXCEPTION_TYPES = exports.TIME_GROUPS = exports.SHIPMENT_GROUPS = exports.PROBLEM_STATUSES = exports.QUICK_SEARCH_LIMIT = exports.RECENT_ACTIVITY_LIMIT = exports.REPORT_UTC_OFFSET_MINUTES = exports.MAX_RANGE_DAYS = exports.MAX_EXPORT_ROWS = exports.MAX_REPORT_ROWS = void 0;
const client_1 = require("@prisma/client");
// Reports read every matching row into memory, so ranges are capped.
exports.MAX_REPORT_ROWS = 50_000;
// Max rows the frontend may pull at once for a CSV / PDF export (?all=true).
exports.MAX_EXPORT_ROWS = 5_000;
// Longest date range a report accepts.
exports.MAX_RANGE_DAYS = 366;
// Day boundaries for "per day" numbers. 0 = UTC (matches the UI's date presets).
// For Bangladesh time use 360 and change ymd() in report.shared.tsx to match.
exports.REPORT_UTC_OFFSET_MINUTES = 0;
// Rows in the dashboard's "Recent activity" list.
exports.RECENT_ACTIVITY_LIMIT = 10;
// Results per section in the quick search box.
exports.QUICK_SEARCH_LIMIT = 8;
exports.PROBLEM_STATUSES = [
    client_1.ShipmentStatus.ON_HOLD,
    client_1.ShipmentStatus.DELAYED,
    client_1.ShipmentStatus.FAILED_DELIVERY,
    client_1.ShipmentStatus.DAMAGED,
    client_1.ShipmentStatus.LOST,
    client_1.ShipmentStatus.RETURNED,
];
exports.SHIPMENT_GROUPS = [
    "day",
    "week",
    "month",
    "status",
    "originBranch",
    "destinationBranch",
    "destinationCity",
    "serviceType",
    "cargoMode",
];
exports.TIME_GROUPS = ["day", "week", "month"];
exports.EXCEPTION_TYPES = ["exceptions", "delayed", "overdue", "returned", "delivered"];
exports.REVENUE_GROUPS = ["day", "month", "method", "customer"];
exports.ReportMessages = {
    DASHBOARD: "Dashboard retrieved successfully",
    SEARCH: "Search results retrieved successfully",
    SHIPMENTS: "Shipment report retrieved successfully",
    EXCEPTIONS: "Exception report retrieved successfully",
    REVENUE: "Revenue report retrieved successfully",
    OUTSTANDING: "Outstanding payments retrieved successfully",
    INVALID_DATE: "Dates must be valid and in YYYY-MM-DD format",
    INVALID_RANGE: "The start date must be on or before the end date",
    RANGE_TOO_LONG: `The date range can be at most ${exports.MAX_RANGE_DAYS} days`,
    TOO_MANY_ROWS: "Too many records for this report. Narrow the date range or filters.",
};
