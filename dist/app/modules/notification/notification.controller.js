"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const notification_constant_1 = require("./notification.constant");
const notification_services_1 = require("./notification.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
const getAllNotifications = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...notification_constant_1.NOTIFICATION_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await notification_services_1.NotificationServices.getAllNotifications(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: notification_constant_1.NotificationMessages.RETRIEVED_ALL,
        meta: { ...result.meta, counts: result.counts },
        data: result.data,
    });
});
const getNotificationById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await notification_services_1.NotificationServices.getNotificationById(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: notification_constant_1.NotificationMessages.RETRIEVED,
        data: result,
    });
});
const sendNotification = (0, catchAsync_1.default)(async (req, res) => {
    const result = await notification_services_1.NotificationServices.sendNotification(req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: notification_constant_1.NotificationMessages.SENT,
        data: result,
    });
});
const retryNotification = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await notification_services_1.NotificationServices.retryNotification(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: notification_constant_1.NotificationMessages.RETRIED,
        data: result,
    });
});
exports.NotificationControllers = {
    getAllNotifications,
    getNotificationById,
    sendNotification,
    retryNotification,
};
