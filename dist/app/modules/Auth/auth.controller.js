"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const http_status_1 = __importDefault(require("http-status"));
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const getParams_1 = require("../../../helpers/getParams");
const auth_service_1 = require("./auth.service");
// The refresh token lives only in an httpOnly cookie (never in the JSON body).
// If the frontend and the API are on different sites (e.g. app.com and api.com),
// set COOKIE_SAME_SITE=none in .env (needs HTTPS).
const REFRESH_COOKIE = "refreshToken";
const isProduction = process.env.NODE_ENV === "production";
const sameSite = process.env.COOKIE_SAME_SITE || "lax";
const cookieOptions = {
    httpOnly: true,
    secure: isProduction || sameSite === "none",
    sameSite,
    path: "/",
};
const setRefreshCookie = (res, token) => res.cookie(REFRESH_COOKIE, token, { ...cookieOptions, maxAge: 30 * 24 * 60 * 60 * 1000 });
const clearRefreshCookie = (res) => res.clearCookie(REFRESH_COOKIE, cookieOptions);
// ===============================
// LOGIN
// ===============================
const loginUser = (0, catchAsync_1.default)(async (req, res) => {
    const result = await auth_service_1.AuthServices.loginUser(req.body, req);
    const { refreshToken, ...others } = result;
    setRefreshCookie(res, refreshToken);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: "Logged in Successfully",
        data: others,
    });
});
// ===============================
// REFRESH TOKEN
// ===============================
const refreshAccessToken = (0, catchAsync_1.default)(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    let result;
    try {
        // the service answers 401 for a missing / bad token
        result = await auth_service_1.AuthServices.refreshToken(token, req);
    }
    catch (error) {
        clearRefreshCookie(res);
        throw error;
    }
    const { refreshToken, ...others } = result;
    // rotation: the old token is revoked, the new one replaces it
    setRefreshCookie(res, refreshToken);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: "Access Token Generated Successfully",
        data: others,
    });
});
// ===============================
// CHANGE PASSWORD
// ===============================
const changePassword = (0, catchAsync_1.default)(async (req, res) => {
    const result = await auth_service_1.AuthServices.changePassword(req.user, req.body);
    (0, sendResponse_1.default)(res, {
        statusCode: 200,
        success: true,
        message: "Password changed successfully",
        data: result,
    });
});
// ===============================
// LOGOUT
// ===============================
const logout = (0, catchAsync_1.default)(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    const result = await auth_service_1.AuthServices.logout(token);
    clearRefreshCookie(res);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: "Logout successful",
        data: result,
    });
});
// ===============================
// LOGOUT ALL DEVICES
// ===============================
const logoutFromAllDevices = (0, catchAsync_1.default)(async (req, res) => {
    // FIX: userType is required by the service
    const result = await auth_service_1.AuthServices.logoutFromAllDevices(req.user.id);
    clearRefreshCookie(res);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: "Logged out from all devices",
        data: result,
    });
});
// ===============================
// GET MY DEVICES
// ===============================
const getMyDevices = (0, catchAsync_1.default)(async (req, res) => {
    // FIX: userType is required by the service
    const result = await auth_service_1.AuthServices.getMyDevices(req.user.id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: "Devices fetched successfully",
        data: result,
    });
});
// ===============================
// REMOVE DEVICE
// ===============================
const removeDevice = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    // FIX: userType is required by the service
    const result = await auth_service_1.AuthServices.removeDevice(id, req.user.id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: "Device removed successfully",
        data: result,
    });
});
// ===============================
// FORGOT / RESET PASSWORD (reset also finishes a customer invite)
// ===============================
const forgotPassword = (0, catchAsync_1.default)(async (req, res) => {
    const result = await auth_service_1.AuthServices.forgotPassword(req.body);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: result.message,
        data: null,
    });
});
const resetPassword = (0, catchAsync_1.default)(async (req, res) => {
    await auth_service_1.AuthServices.resetPassword(req.body);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: "Your password is set. You can sign in now.",
        data: null,
    });
});
// ===============================
// CUSTOMER PORTAL
// ===============================
// website: an existing customer asks for portal access with their email
const customerSignup = (0, catchAsync_1.default)(async (req, res) => {
    const result = await auth_service_1.AuthServices.customerSignup(req.body);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: result.message,
        data: null,
    });
});
// staff: "Invite to portal" on a customer
const inviteCustomer = (0, catchAsync_1.default)(async (req, res) => {
    const result = await auth_service_1.AuthServices.inviteCustomer(String(req.body?.customerId || ""), req.user.id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: result.status === "ACTIVE"
            ? "This customer already has an account. We emailed them a password reset link."
            : `Invite sent to ${result.email}`,
        data: result,
    });
});
exports.AuthController = {
    loginUser,
    refreshToken: refreshAccessToken,
    changePassword,
    logout,
    logoutFromAllDevices,
    getMyDevices,
    removeDevice,
    forgotPassword,
    resetPassword,
    customerSignup,
    inviteCustomer,
};
