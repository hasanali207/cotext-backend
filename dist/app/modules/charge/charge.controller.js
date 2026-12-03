"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChargeControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const charge_constant_1 = require("./charge.constant");
const charge_services_1 = require("./charge.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
const createCharge = (0, catchAsync_1.default)(async (req, res) => {
    const result = await charge_services_1.ChargeServices.createCharge(req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: charge_constant_1.ChargeMessages.CREATED,
        data: result,
    });
});
const getAllCharges = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...charge_constant_1.CHARGE_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await charge_services_1.ChargeServices.getAllCharges(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: charge_constant_1.ChargeMessages.RETRIEVED_ALL,
        meta: { ...result.meta, totalAmount: result.totalAmount },
        data: result.data,
    });
});
const getChargeById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await charge_services_1.ChargeServices.getChargeById(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: charge_constant_1.ChargeMessages.RETRIEVED,
        data: result,
    });
});
const updateCharge = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await charge_services_1.ChargeServices.updateCharge(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: charge_constant_1.ChargeMessages.UPDATED,
        data: result,
    });
});
const deleteCharge = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await charge_services_1.ChargeServices.deleteCharge(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: charge_constant_1.ChargeMessages.DELETED,
        data: result,
    });
});
const applyServicePricing = (0, catchAsync_1.default)(async (req, res) => {
    const result = await charge_services_1.ChargeServices.applyServicePricing(req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: charge_constant_1.ChargeMessages.PRICING_APPLIED,
        data: result,
    });
});
exports.ChargeControllers = {
    createCharge,
    getAllCharges,
    getChargeById,
    updateCharge,
    deleteCharge,
    applyServicePricing,
};
