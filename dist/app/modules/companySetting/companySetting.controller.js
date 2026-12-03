"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompanySettingControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const companySetting_constant_1 = require("./companySetting.constant");
const companySetting_services_1 = require("./companySetting.services");
// ===============================
// GET COMPANY SETTING
// ===============================
const getCompanySetting = (0, catchAsync_1.default)(async (_req, res) => {
    const result = await companySetting_services_1.CompanySettingServices.getCompanySetting();
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: companySetting_constant_1.CompanySettingMessages.RETRIEVED,
        data: result,
    });
});
// ===============================
// GET PUBLIC BRANDING (tracking page)
// ===============================
const getPublicCompanySetting = (0, catchAsync_1.default)(async (_req, res) => {
    const result = await companySetting_services_1.CompanySettingServices.getPublicCompanySetting();
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: companySetting_constant_1.CompanySettingMessages.PUBLIC_RETRIEVED,
        data: result,
    });
});
// ===============================
// UPDATE COMPANY SETTING
// ===============================
const updateCompanySetting = (0, catchAsync_1.default)(async (req, res) => {
    const result = await companySetting_services_1.CompanySettingServices.updateCompanySetting(req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: companySetting_constant_1.CompanySettingMessages.UPDATED,
        data: result,
    });
});
exports.CompanySettingControllers = {
    getCompanySetting,
    getPublicCompanySetting,
    updateCompanySetting,
};
