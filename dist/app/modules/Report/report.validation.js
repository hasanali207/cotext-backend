"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.outstandingReportSchema = exports.revenueReportSchema = exports.exceptionsReportSchema = exports.shipmentsReportSchema = exports.quickSearchSchema = exports.dashboardSchema = void 0;
const zod_1 = require("zod");
const report_constant_1 = require("./report.constant");
const day = zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the YYYY-MM-DD format");
const positiveInt = zod_1.z.string().regex(/^\d+$/, "Must be a whole number");
const flag = zod_1.z.enum(["true", "false"]);
const SHIPMENT_STATUSES = [
    "BOOKED", "RECEIVED", "PROCESSING", "DISPATCHED", "IN_TRANSIT", "ARRIVED_AT_DESTINATION",
    "OUT_FOR_DELIVERY", "DELIVERED", "ON_HOLD", "DELAYED", "FAILED_DELIVERY", "DAMAGED",
    "LOST", "RETURNED", "CANCELLED",
];
const CARGO_MODES = ["AIR", "SEA", "ROAD", "MULTIMODAL"];
const range = { from: day.optional(), to: day.optional() };
const paging = { page: positiveInt.optional(), limit: positiveInt.optional() };
exports.dashboardSchema = zod_1.z.object({
    query: zod_1.z.object(range),
});
exports.quickSearchSchema = zod_1.z.object({
    query: zod_1.z.object({
        q: zod_1.z.string().trim().max(100).optional(),
    }),
});
exports.shipmentsReportSchema = zod_1.z.object({
    query: zod_1.z.object({
        ...range,
        groupBy: zod_1.z.enum(report_constant_1.SHIPMENT_GROUPS).optional(),
        branchId: zod_1.z.string().optional(),
        status: zod_1.z.enum(SHIPMENT_STATUSES).optional(),
        serviceTypeId: zod_1.z.string().optional(),
        cargoMode: zod_1.z.enum(CARGO_MODES).optional(),
    }),
});
exports.exceptionsReportSchema = zod_1.z.object({
    query: zod_1.z.object({
        ...range,
        ...paging,
        type: zod_1.z.enum(report_constant_1.EXCEPTION_TYPES).optional(),
        status: zod_1.z.enum(SHIPMENT_STATUSES).optional(),
        branchId: zod_1.z.string().optional(),
        all: flag.optional(),
    }),
});
exports.revenueReportSchema = zod_1.z.object({
    query: zod_1.z.object({
        ...range,
        groupBy: zod_1.z.enum(report_constant_1.REVENUE_GROUPS).optional(),
    }),
});
exports.outstandingReportSchema = zod_1.z.object({
    query: zod_1.z.object({
        ...paging,
        customerId: zod_1.z.string().optional(),
        all: flag.optional(),
    }),
});
