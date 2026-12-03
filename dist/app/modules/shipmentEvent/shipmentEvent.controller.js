"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShipmentEventControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const shipmentEvent_constant_1 = require("./shipmentEvent.constant");
const shipmentEvent_services_1 = require("./shipmentEvent.services");
const notification_services_1 = require("../notification/notification.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
// ===============================
// ADD NOTE EVENT
// ===============================
const createShipmentEvent = (0, catchAsync_1.default)(async (req, res) => {
    const result = await shipmentEvent_services_1.ShipmentEventServices.createShipmentEvent(req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: shipmentEvent_constant_1.ShipmentEventMessages.CREATED,
        data: result,
    });
});
// ===============================
// GET ALL EVENTS
// ===============================
const getAllShipmentEvents = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...shipmentEvent_constant_1.SHIPMENT_EVENT_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await shipmentEvent_services_1.ShipmentEventServices.getAllShipmentEvents(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipmentEvent_constant_1.ShipmentEventMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
// ===============================
// GET EVENT BY ID
// ===============================
const getShipmentEventById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipmentEvent_services_1.ShipmentEventServices.getShipmentEventById(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipmentEvent_constant_1.ShipmentEventMessages.RETRIEVED,
        data: result,
    });
});
// ===============================
// UPDATE EVENT
// ===============================
const updateShipmentEvent = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipmentEvent_services_1.ShipmentEventServices.updateShipmentEvent(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipmentEvent_constant_1.ShipmentEventMessages.UPDATED,
        data: result,
    });
});
// ===============================
// SCAN
// ===============================
const scanShipment = (0, catchAsync_1.default)(async (req, res) => {
    const result = await shipmentEvent_services_1.ShipmentEventServices.scanShipment(req.body, actorOf(req));
    notification_services_1.NotificationServices.notifyShipmentStatus(result.shipment.id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipmentEvent_constant_1.ShipmentEventMessages.SCANNED,
        data: result,
    });
});
// ===============================
// BULK SCAN
// ===============================
const bulkScan = (0, catchAsync_1.default)(async (req, res) => {
    const result = await shipmentEvent_services_1.ShipmentEventServices.bulkScan(req.body, actorOf(req));
    for (const item of result.results) {
        if (item.success && item.shipmentId)
            notification_services_1.NotificationServices.notifyShipmentStatus(item.shipmentId);
    }
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipmentEvent_constant_1.ShipmentEventMessages.BULK_SCANNED,
        data: result,
    });
});
exports.ShipmentEventControllers = {
    createShipmentEvent,
    getAllShipmentEvents,
    getShipmentEventById,
    updateShipmentEvent,
    scanShipment,
    bulkScan,
};
