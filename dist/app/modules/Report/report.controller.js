"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const report_constant_1 = require("./report.constant");
const report_services_1 = require("./report.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
const dashboard = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, ["from", "to"]);
    const result = await report_services_1.ReportServices.getDashboard(params, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: report_constant_1.ReportMessages.DASHBOARD,
        data: result,
    });
});
const quickSearch = (0, catchAsync_1.default)(async (req, res) => {
    const result = await report_services_1.ReportServices.quickSearch(String(req.query.q ?? ""), actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: report_constant_1.ReportMessages.SEARCH,
        data: result,
    });
});
const shipmentsReport = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, ["from", "to", "groupBy", "branchId", "status", "serviceTypeId", "cargoMode"]);
    const result = await report_services_1.ReportServices.shipmentsReport(params, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: report_constant_1.ReportMessages.SHIPMENTS,
        data: result,
    });
});
// meta carries the paging plus the status summary (the UI reads res.data.meta.summary)
const exceptionsReport = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, ["from", "to", "type", "status", "branchId", "all"]);
    const options = (0, pick_1.default)(req.query, ["page", "limit"]);
    const result = await report_services_1.ReportServices.exceptionsReport(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: report_constant_1.ReportMessages.EXCEPTIONS,
        meta: { ...result.meta, summary: result.summary, type: result.type, range: result.range },
        data: result.data,
    });
});
const revenueReport = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, ["from", "to", "groupBy"]);
    const result = await report_services_1.ReportServices.revenueReport(params, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: report_constant_1.ReportMessages.REVENUE,
        data: result,
    });
});
// meta carries the paging plus totals / aging / byCustomer (the UI reads res.data.meta.*)
const outstandingReport = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, ["customerId", "all"]);
    const options = (0, pick_1.default)(req.query, ["page", "limit"]);
    const result = await report_services_1.ReportServices.outstandingReport(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: report_constant_1.ReportMessages.OUTSTANDING,
        meta: {
            ...result.meta,
            asOf: result.asOf,
            totals: result.totals,
            aging: result.aging,
            byCustomer: result.byCustomer,
        },
        data: result.data,
    });
});
exports.ReportControllers = {
    dashboard,
    quickSearch,
    shipmentsReport,
    exceptionsReport,
    revenueReport,
    outstandingReport,
};
