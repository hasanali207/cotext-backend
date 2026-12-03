"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountRequestControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const accountRequest_constant_1 = require("./accountRequest.constant");
const accountRequest_service_1 = require("./accountRequest.service");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
// behind a proxy (Render, Nginx ...) set app.set("trust proxy", 1) so req.ip is the real client
const clientIp = (req) => req.ip || req.socket?.remoteAddress || undefined;
const create = (0, catchAsync_1.default)(async (req, res) => {
    const result = await accountRequest_service_1.AccountRequestServices.create(req.body, clientIp(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: result.message,
        data: null,
    });
});
const getAll = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, ["status", "searchTerm"]);
    const options = (0, pick_1.default)(req.query, ["page", "limit"]);
    const result = await accountRequest_service_1.AccountRequestServices.getAll(params, options);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: accountRequest_constant_1.AccountRequestMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
const getById = (0, catchAsync_1.default)(async (req, res) => {
    const result = await accountRequest_service_1.AccountRequestServices.getById(String(req.params.id));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: accountRequest_constant_1.AccountRequestMessages.RETRIEVED,
        data: result,
    });
});
const approve = (0, catchAsync_1.default)(async (req, res) => {
    const result = await accountRequest_service_1.AccountRequestServices.approve(String(req.params.id), actorOf(req), req.body);
    const message = result.inviteError
        ? `Approved, but the invite email was not sent: ${result.inviteError}`
        : `Approved. Invite sent to ${result.invite?.email}`;
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message,
        data: result,
    });
});
const reject = (0, catchAsync_1.default)(async (req, res) => {
    const result = await accountRequest_service_1.AccountRequestServices.reject(String(req.params.id), actorOf(req), req.body ?? {});
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: accountRequest_constant_1.AccountRequestMessages.REJECTED,
        data: result,
    });
});
exports.AccountRequestControllers = { create, getAll, getById, approve, reject };
