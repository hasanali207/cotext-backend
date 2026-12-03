"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const payment_constant_1 = require("./payment.constant");
const payment_services_1 = require("./payment.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
const createPayment = (0, catchAsync_1.default)(async (req, res) => {
    const result = await payment_services_1.PaymentServices.createPayment(req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: payment_constant_1.PaymentMessages.CREATED,
        data: result,
    });
});
const getAllPayments = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...payment_constant_1.PAYMENT_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await payment_services_1.PaymentServices.getAllPayments(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: payment_constant_1.PaymentMessages.RETRIEVED_ALL,
        meta: { ...result.meta, totalReceived: result.totalReceived },
        data: result.data,
    });
});
const getPaymentById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await payment_services_1.PaymentServices.getPaymentById(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: payment_constant_1.PaymentMessages.RETRIEVED,
        data: result,
    });
});
const updatePayment = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await payment_services_1.PaymentServices.updatePayment(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: payment_constant_1.PaymentMessages.UPDATED,
        data: result,
    });
});
const reversePayment = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await payment_services_1.PaymentServices.reversePayment(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: payment_constant_1.PaymentMessages.REVERSED,
        data: result,
    });
});
exports.PaymentControllers = {
    createPayment,
    getAllPayments,
    getPaymentById,
    updatePayment,
    reversePayment,
};
