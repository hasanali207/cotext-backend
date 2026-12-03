"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShipmentControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const shipment_constant_1 = require("./shipment.constant");
const shipment_services_1 = require("./shipment.services");
const notification_services_1 = require("../notification/notification.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
// ===============================
// CREATE SHIPMENT
// ===============================
const createShipment = (0, catchAsync_1.default)(async (req, res) => {
    const result = await shipment_services_1.ShipmentServices.createShipment(req.body, actorOf(req));
    // customers are told about a booked shipment (drafts are not)
    if (result.recordStatus === "BOOKED")
        notification_services_1.NotificationServices.notifyShipmentStatus(result.id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: shipment_constant_1.ShipmentMessages.CREATED,
        data: result,
    });
});
// ===============================
// GET ALL SHIPMENTS
// ===============================
const getAllShipments = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...shipment_constant_1.SHIPMENT_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await shipment_services_1.ShipmentServices.getAllShipments(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipment_constant_1.ShipmentMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
// ===============================
// GET SHIPMENT BY ID
// ===============================
const getShipmentById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipment_services_1.ShipmentServices.getShipmentById(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipment_constant_1.ShipmentMessages.RETRIEVED,
        data: result,
    });
});
// ===============================
// LOOKUP (tracking number / manual reference / package barcode)
// ===============================
const lookupShipment = (0, catchAsync_1.default)(async (req, res) => {
    const code = (0, getParams_1.getParam)(req.params.code);
    const result = await shipment_services_1.ShipmentServices.lookupShipment(code, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipment_constant_1.ShipmentMessages.LOOKUP,
        data: result,
    });
});
// ===============================
// UPDATE SHIPMENT
// ===============================
const updateShipment = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipment_services_1.ShipmentServices.updateShipment(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipment_constant_1.ShipmentMessages.UPDATED,
        data: result,
    });
});
// ===============================
// BOOK SHIPMENT (draft -> booked)
// ===============================
const bookShipment = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipment_services_1.ShipmentServices.bookShipment(id, actorOf(req));
    notification_services_1.NotificationServices.notifyShipmentStatus(result.id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipment_constant_1.ShipmentMessages.BOOKED,
        data: result,
    });
});
// ===============================
// CONFIRM SHIPMENT (booked -> confirmed)
// ===============================
const confirmShipment = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipment_services_1.ShipmentServices.confirmShipment(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipment_constant_1.ShipmentMessages.CONFIRMED,
        data: result,
    });
});
// ===============================
// CANCEL SHIPMENT
// ===============================
const cancelShipment = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipment_services_1.ShipmentServices.cancelShipment(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipment_constant_1.ShipmentMessages.CANCELLED,
        data: result,
    });
});
// ===============================
// UPDATE SHIPMENT STATUS
// ===============================
const updateShipmentStatus = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipment_services_1.ShipmentServices.updateShipmentStatus(id, req.body, actorOf(req));
    notification_services_1.NotificationServices.notifyShipmentStatus(result.shipment.id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipment_constant_1.ShipmentMessages.STATUS_UPDATED,
        data: result,
    });
});
// ===============================
// DELETE SHIPMENT (drafts only)
// ===============================
const deleteShipment = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipment_services_1.ShipmentServices.deleteShipment(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipment_constant_1.ShipmentMessages.DELETED,
        data: result,
    });
});
exports.ShipmentControllers = {
    createShipment,
    getAllShipments,
    getShipmentById,
    lookupShipment,
    updateShipment,
    bookShipment,
    confirmShipment,
    cancelShipment,
    updateShipmentStatus,
    deleteShipment,
};
