"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShipmentTransferControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const shipmentTransfer_constant_1 = require("./shipmentTransfer.constant");
const shipmentTransfer_services_1 = require("./shipmentTransfer.services");
const notification_services_1 = require("../notification/notification.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
// ===============================
// DISPATCH (create transfer)
// ===============================
const createTransfer = (0, catchAsync_1.default)(async (req, res) => {
    const result = await shipmentTransfer_services_1.ShipmentTransferServices.createTransfer(req.body, actorOf(req));
    notification_services_1.NotificationServices.notifyShipmentStatus(result.shipmentId);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: shipmentTransfer_constant_1.TransferMessages.CREATED,
        data: result,
    });
});
// ===============================
// GET ALL TRANSFERS
// ===============================
const getAllTransfers = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...shipmentTransfer_constant_1.TRANSFER_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await shipmentTransfer_services_1.ShipmentTransferServices.getAllTransfers(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipmentTransfer_constant_1.TransferMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
// ===============================
// GET TRANSFER BY ID
// ===============================
const getTransferById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipmentTransfer_services_1.ShipmentTransferServices.getTransferById(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipmentTransfer_constant_1.TransferMessages.RETRIEVED,
        data: result,
    });
});
// ===============================
// UPDATE TRANSFER
// ===============================
const updateTransfer = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipmentTransfer_services_1.ShipmentTransferServices.updateTransfer(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipmentTransfer_constant_1.TransferMessages.UPDATED,
        data: result,
    });
});
// ===============================
// RECEIVE TRANSFER
// ===============================
const receiveTransfer = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipmentTransfer_services_1.ShipmentTransferServices.receiveTransfer(id, req.body, actorOf(req));
    notification_services_1.NotificationServices.notifyShipmentStatus(result.shipmentId);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipmentTransfer_constant_1.TransferMessages.RECEIVED,
        data: result,
    });
});
// ===============================
// CANCEL TRANSFER
// ===============================
const cancelTransfer = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipmentTransfer_services_1.ShipmentTransferServices.cancelTransfer(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipmentTransfer_constant_1.TransferMessages.CANCELLED,
        data: result,
    });
});
// ===============================
// DELETE TRANSFER
// ===============================
const deleteTransfer = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await shipmentTransfer_services_1.ShipmentTransferServices.deleteTransfer(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: shipmentTransfer_constant_1.TransferMessages.DELETED,
        data: result,
    });
});
exports.ShipmentTransferControllers = {
    createTransfer,
    getAllTransfers,
    getTransferById,
    updateTransfer,
    receiveTransfer,
    cancelTransfer,
    deleteTransfer,
};
