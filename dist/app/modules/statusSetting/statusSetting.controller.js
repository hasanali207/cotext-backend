"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatusSettingControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const statusSetting_constant_1 = require("./statusSetting.constant");
const statusSetting_services_1 = require("./statusSetting.services");
// ===============================
// GET ALL STATUS SETTINGS
// ===============================
const getAllStatusSettings = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...statusSetting_constant_1.STATUS_SETTING_FILTERABLE_FIELDS]);
    const result = await statusSetting_services_1.StatusSettingServices.getAllStatusSettings(params);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: statusSetting_constant_1.StatusSettingMessages.RETRIEVED_ALL,
        data: result,
    });
});
// ===============================
// GET PUBLIC STATUS FLOW
// ===============================
const getPublicStatusFlow = (0, catchAsync_1.default)(async (_req, res) => {
    const result = await statusSetting_services_1.StatusSettingServices.getPublicStatusFlow();
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: statusSetting_constant_1.StatusSettingMessages.PUBLIC_RETRIEVED,
        data: result,
    });
});
// ===============================
// GET STATUS SETTING BY ID
// ===============================
const getStatusSettingById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await statusSetting_services_1.StatusSettingServices.getStatusSettingById(id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: statusSetting_constant_1.StatusSettingMessages.RETRIEVED,
        data: result,
    });
});
// ===============================
// UPDATE STATUS SETTING
// ===============================
const updateStatusSetting = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await statusSetting_services_1.StatusSettingServices.updateStatusSetting(id, req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: statusSetting_constant_1.StatusSettingMessages.UPDATED,
        data: result,
    });
});
// ===============================
// RESET STATUS SETTING
// ===============================
const resetStatusSetting = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await statusSetting_services_1.StatusSettingServices.resetStatusSetting(id, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: statusSetting_constant_1.StatusSettingMessages.RESET,
        data: result,
    });
});
exports.StatusSettingControllers = {
    getAllStatusSettings,
    getPublicStatusFlow,
    getStatusSettingById,
    updateStatusSetting,
    resetStatusSetting,
};
