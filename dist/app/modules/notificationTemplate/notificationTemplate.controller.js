"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationTemplateControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const notificationTemplate_constant_1 = require("./notificationTemplate.constant");
const notificationTemplate_services_1 = require("./notificationTemplate.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
const createTemplate = (0, catchAsync_1.default)(async (req, res) => {
    const result = await notificationTemplate_services_1.NotificationTemplateServices.createTemplate(req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: notificationTemplate_constant_1.TemplateMessages.CREATED,
        data: result,
    });
});
const getAllTemplates = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...notificationTemplate_constant_1.TEMPLATE_FILTERABLE_FIELDS]);
    const result = await notificationTemplate_services_1.NotificationTemplateServices.getAllTemplates(params);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: notificationTemplate_constant_1.TemplateMessages.RETRIEVED_ALL,
        data: result,
    });
});
const getPlaceholders = (0, catchAsync_1.default)(async (_req, res) => {
    const result = await notificationTemplate_services_1.NotificationTemplateServices.getPlaceholders();
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: notificationTemplate_constant_1.TemplateMessages.PLACEHOLDERS,
        data: result,
    });
});
const getTemplateById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await notificationTemplate_services_1.NotificationTemplateServices.getTemplateById(id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: notificationTemplate_constant_1.TemplateMessages.RETRIEVED,
        data: result,
    });
});
const updateTemplate = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await notificationTemplate_services_1.NotificationTemplateServices.updateTemplate(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: notificationTemplate_constant_1.TemplateMessages.UPDATED,
        data: result,
    });
});
const deleteTemplate = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await notificationTemplate_services_1.NotificationTemplateServices.deleteTemplate(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: notificationTemplate_constant_1.TemplateMessages.DELETED,
        data: result,
    });
});
const previewTemplate = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await notificationTemplate_services_1.NotificationTemplateServices.previewTemplate(id, req.body);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: notificationTemplate_constant_1.TemplateMessages.PREVIEW,
        data: result,
    });
});
const testTemplate = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await notificationTemplate_services_1.NotificationTemplateServices.testTemplate(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: notificationTemplate_constant_1.TemplateMessages.TEST_SENT,
        data: result,
    });
});
exports.NotificationTemplateControllers = {
    createTemplate,
    getAllTemplates,
    getPlaceholders,
    getTemplateById,
    updateTemplate,
    deleteTemplate,
    previewTemplate,
    testTemplate,
};
