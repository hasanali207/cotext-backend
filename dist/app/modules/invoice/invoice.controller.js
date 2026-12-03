"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const invoice_constant_1 = require("./invoice.constant");
const invoice_services_1 = require("./invoice.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
const createInvoice = (0, catchAsync_1.default)(async (req, res) => {
    const result = await invoice_services_1.InvoiceServices.createInvoice(req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: invoice_constant_1.InvoiceMessages.CREATED,
        data: result,
    });
});
const getAllInvoices = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...invoice_constant_1.INVOICE_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await invoice_services_1.InvoiceServices.getAllInvoices(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: invoice_constant_1.InvoiceMessages.RETRIEVED_ALL,
        meta: { ...result.meta, totals: result.totals },
        data: result.data,
    });
});
const getInvoiceById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await invoice_services_1.InvoiceServices.getInvoiceById(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: invoice_constant_1.InvoiceMessages.RETRIEVED,
        data: result,
    });
});
const updateInvoice = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await invoice_services_1.InvoiceServices.updateInvoice(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: invoice_constant_1.InvoiceMessages.UPDATED,
        data: result,
    });
});
const issueInvoice = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await invoice_services_1.InvoiceServices.issueInvoice(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: invoice_constant_1.InvoiceMessages.ISSUED,
        data: result,
    });
});
const cancelInvoice = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await invoice_services_1.InvoiceServices.cancelInvoice(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: invoice_constant_1.InvoiceMessages.CANCELLED,
        data: result,
    });
});
const deleteInvoice = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await invoice_services_1.InvoiceServices.deleteInvoice(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: invoice_constant_1.InvoiceMessages.DELETED,
        data: result,
    });
});
exports.InvoiceControllers = {
    createInvoice,
    getAllInvoices,
    getInvoiceById,
    updateInvoice,
    issueInvoice,
    cancelInvoice,
    deleteInvoice,
};
