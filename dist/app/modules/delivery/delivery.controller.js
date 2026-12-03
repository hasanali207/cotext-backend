"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeliveryControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const delivery_constant_1 = require("./delivery.constant");
const delivery_services_1 = require("./delivery.services");
const notification_services_1 = require("../notification/notification.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
// ===============================
// ASSIGN DELIVERY
// ===============================
const createDelivery = (0, catchAsync_1.default)(async (req, res) => {
    const result = await delivery_services_1.DeliveryServices.createDelivery(req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: delivery_constant_1.DeliveryMessages.CREATED,
        data: result,
    });
});
// ===============================
// GET ALL DELIVERIES
// ===============================
const getAllDeliveries = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...delivery_constant_1.DELIVERY_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await delivery_services_1.DeliveryServices.getAllDeliveries(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: delivery_constant_1.DeliveryMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
// ===============================
// SUMMARY
// ===============================
const getDeliverySummary = (0, catchAsync_1.default)(async (req, res) => {
    const result = await delivery_services_1.DeliveryServices.getDeliverySummary(actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: delivery_constant_1.DeliveryMessages.SUMMARY,
        data: result,
    });
});
// ===============================
// DRIVERS
// ===============================
const getDrivers = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, ["searchTerm"]);
    const result = await delivery_services_1.DeliveryServices.getDrivers(params);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: delivery_constant_1.DeliveryMessages.DRIVERS,
        data: result,
    });
});
// ===============================
// GET DELIVERY BY ID
// ===============================
const getDeliveryById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await delivery_services_1.DeliveryServices.getDeliveryById(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: delivery_constant_1.DeliveryMessages.RETRIEVED,
        data: result,
    });
});
// ===============================
// UPDATE DELIVERY
// ===============================
const updateDelivery = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await delivery_services_1.DeliveryServices.updateDelivery(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: delivery_constant_1.DeliveryMessages.UPDATED,
        data: result,
    });
});
// ===============================
// START DELIVERY
// ===============================
const startDelivery = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await delivery_services_1.DeliveryServices.startDelivery(id, actorOf(req));
    notification_services_1.NotificationServices.notifyShipmentStatus(result.shipmentId);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: delivery_constant_1.DeliveryMessages.STARTED,
        data: result,
    });
});
// ===============================
// RECORD ATTEMPT
// ===============================
const recordAttempt = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await delivery_services_1.DeliveryServices.recordAttempt(id, req.body, actorOf(req));
    notification_services_1.NotificationServices.notifyShipmentStatus(result.shipmentId);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: delivery_constant_1.DeliveryMessages.ATTEMPT_RECORDED,
        data: result,
    });
});
// ===============================
// CANCEL DELIVERY
// ===============================
const cancelDelivery = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await delivery_services_1.DeliveryServices.cancelDelivery(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: delivery_constant_1.DeliveryMessages.CANCELLED,
        data: result,
    });
});
// ===============================
// DELETE DELIVERY
// ===============================
const deleteDelivery = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await delivery_services_1.DeliveryServices.deleteDelivery(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: delivery_constant_1.DeliveryMessages.DELETED,
        data: result,
    });
});
exports.DeliveryControllers = {
    createDelivery,
    getAllDeliveries,
    getDeliverySummary,
    getDrivers,
    getDeliveryById,
    updateDelivery,
    startDelivery,
    recordAttempt,
    cancelDelivery,
    deleteDelivery,
};
