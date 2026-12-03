"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PublicTrackingControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const publicTracking_constant_1 = require("./publicTracking.constant");
const publicTracking_rateLimit_1 = require("./publicTracking.rateLimit");
const publicTracking_services_1 = require("./publicTracking.services");
// ===============================
// TRACKING PAGE SETTINGS (branding + status flow)
// ===============================
const getTrackingConfig = (0, catchAsync_1.default)(async (_req, res) => {
    const result = await publicTracking_services_1.PublicTrackingServices.getTrackingConfig();
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: publicTracking_constant_1.PublicTrackingMessages.CONFIG,
        data: result,
    });
});
// ===============================
// TRACK A SHIPMENT
// ===============================
const trackShipment = (0, catchAsync_1.default)(async (req, res) => {
    const number = (0, getParams_1.getParam)(req.params.number);
    try {
        const result = await publicTracking_services_1.PublicTrackingServices.trackShipment(number);
        (0, sendResponse_1.default)(res, {
            statusCode: http_status_1.default.OK,
            success: true,
            message: publicTracking_constant_1.PublicTrackingMessages.RETRIEVED,
            data: result,
        });
    }
    catch (error) {
        // searches that find nothing count against the visitor (see the rate limiter)
        if (error?.statusCode === http_status_1.default.NOT_FOUND)
            (0, publicTracking_rateLimit_1.recordTrackingMiss)(req);
        throw error;
    }
});
exports.PublicTrackingControllers = {
    getTrackingConfig,
    trackShipment,
};
