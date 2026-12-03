"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.shipmentRelation = exports.tooMany = exports.label = exports.toNumber = exports.zero = exports.rangeOut = exports.eachDay = exports.parseRange = exports.todayRange = exports.dayEnd = exports.dayStart = exports.weekKey = exports.monthKey = exports.dayKey = exports.DAY_MS = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const report_constant_1 = require("./report.constant");
exports.DAY_MS = 24 * 60 * 60 * 1000;
const OFFSET_MS = report_constant_1.REPORT_UTC_OFFSET_MINUTES * 60 * 1000;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
// ---------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------
// "YYYY-MM-DD" of the report day a moment falls on
const dayKey = (date) => new Date(date.getTime() + OFFSET_MS).toISOString().slice(0, 10);
exports.dayKey = dayKey;
// "YYYY-MM"
const monthKey = (date) => (0, exports.dayKey)(date).slice(0, 7);
exports.monthKey = monthKey;
// Monday of the week, "YYYY-MM-DD"
const weekKey = (date) => {
    const local = new Date(date.getTime() + OFFSET_MS);
    const sinceMonday = (local.getUTCDay() + 6) % 7;
    return new Date(local.getTime() - sinceMonday * exports.DAY_MS).toISOString().slice(0, 10);
};
exports.weekKey = weekKey;
// First moment of a "YYYY-MM-DD" day, or null when the text is not a real date
const dayStart = (value) => {
    if (!DAY_PATTERN.test(value))
        return null;
    const [year, month, day] = value.split("-").map(Number);
    const utc = Date.UTC(year, month - 1, day);
    // rejects 2026-02-30 and the like
    if (new Date(utc).toISOString().slice(0, 10) !== value)
        return null;
    return new Date(utc - OFFSET_MS);
};
exports.dayStart = dayStart;
// Last millisecond of the day that starts at `start`
const dayEnd = (start) => new Date(start.getTime() + exports.DAY_MS - 1);
exports.dayEnd = dayEnd;
const todayRange = (now = new Date()) => {
    const start = (0, exports.dayStart)((0, exports.dayKey)(now));
    return { start, end: (0, exports.dayEnd)(start) };
};
exports.todayRange = todayRange;
// from / to query strings -> real moments (whole days). Defaults to the last `defaultDays` days.
const parseRange = (fromRaw, toRaw, defaultDays = 30) => {
    const toStart = toRaw ? (0, exports.dayStart)(toRaw) : (0, exports.todayRange)().start;
    if (!toStart)
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, report_constant_1.ReportMessages.INVALID_DATE);
    const fromStart = fromRaw ? (0, exports.dayStart)(fromRaw) : new Date(toStart.getTime() - (defaultDays - 1) * exports.DAY_MS);
    if (!fromStart)
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, report_constant_1.ReportMessages.INVALID_DATE);
    if (fromStart.getTime() > toStart.getTime()) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, report_constant_1.ReportMessages.INVALID_RANGE);
    }
    const days = Math.round((toStart.getTime() - fromStart.getTime()) / exports.DAY_MS) + 1;
    if (days > report_constant_1.MAX_RANGE_DAYS)
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, report_constant_1.ReportMessages.RANGE_TOO_LONG);
    return { from: fromStart, to: (0, exports.dayEnd)(toStart) };
};
exports.parseRange = parseRange;
// Every day key from `from` to `to`, so charts have no gaps
const eachDay = (from, to) => {
    const days = [];
    for (let time = from.getTime(); time <= to.getTime(); time += exports.DAY_MS) {
        days.push((0, exports.dayKey)(new Date(time)));
    }
    return days;
};
exports.eachDay = eachDay;
// What the API sends back for a range: plain days, like the UI sent them
const rangeOut = (from, to) => ({ from: (0, exports.dayKey)(from), to: (0, exports.dayKey)(to) });
exports.rangeOut = rangeOut;
// ---------------------------------------------------------------------
// Money / numbers
// ---------------------------------------------------------------------
const zero = () => new client_1.Prisma.Decimal(0);
exports.zero = zero;
const toNumber = (value) => value === null || value === undefined ? 0 : new client_1.Prisma.Decimal(value).toNumber();
exports.toNumber = toNumber;
// ---------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------
const label = (value) => value.replaceAll("_", " ");
exports.label = label;
const tooMany = () => new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, report_constant_1.ReportMessages.TOO_MANY_ROWS);
exports.tooMany = tooMany;
// Limits invoices / payments / deliveries ... to the shipments the actor can see.
// Owner / admin get no filter at all (so rows without a shipment are kept too).
const shipmentRelation = (scope) => Object.keys(scope).length > 0 ? { shipment: scope } : {};
exports.shipmentRelation = shipmentRelation;
