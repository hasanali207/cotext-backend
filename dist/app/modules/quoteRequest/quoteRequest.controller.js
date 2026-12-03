"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuoteRequestControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const quoteRequest_constant_1 = require("./quoteRequest.constant");
const quoteRequest_services_1 = require("./quoteRequest.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
// behind a proxy (Render, Nginx ...) set app.set("trust proxy", 1) so req.ip is the real client
const clientIp = (req) => req.ip || req.socket?.remoteAddress || undefined;
// ===============================
// PUBLIC: website form
// ===============================
const create = (0, catchAsync_1.default)(async (req, res) => {
    const result = await quoteRequest_services_1.QuoteRequestServices.create(req.body, {
        ip: clientIp(req),
        userAgent: req.get("user-agent") || undefined,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: result.message,
        data: { quoteNumber: result.quoteNumber },
    });
});
// ===============================
// STAFF
// ===============================
const getAll = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...quoteRequest_constant_1.QUOTE_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await quoteRequest_services_1.QuoteRequestServices.getAll(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: quoteRequest_constant_1.QuoteRequestMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
const getStats = (0, catchAsync_1.default)(async (_req, res) => {
    const result = await quoteRequest_services_1.QuoteRequestServices.getStats();
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: quoteRequest_constant_1.QuoteRequestMessages.STATS,
        data: result,
    });
});
const getById = (0, catchAsync_1.default)(async (req, res) => {
    const result = await quoteRequest_services_1.QuoteRequestServices.getById((0, getParams_1.getParam)(req.params.id));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: quoteRequest_constant_1.QuoteRequestMessages.RETRIEVED,
        data: result,
    });
});
const update = (0, catchAsync_1.default)(async (req, res) => {
    const result = await quoteRequest_services_1.QuoteRequestServices.update((0, getParams_1.getParam)(req.params.id), req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: quoteRequest_constant_1.QuoteRequestMessages.UPDATED,
        data: result,
    });
});
const convertToCustomer = (0, catchAsync_1.default)(async (req, res) => {
    const result = await quoteRequest_services_1.QuoteRequestServices.convertToCustomer((0, getParams_1.getParam)(req.params.id), req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: result.created ? http_status_1.default.CREATED : http_status_1.default.OK,
        success: true,
        message: result.created
            ? quoteRequest_constant_1.QuoteRequestMessages.CONVERTED
            : quoteRequest_constant_1.QuoteRequestMessages.LINKED,
        data: result,
    });
});
const remove = (0, catchAsync_1.default)(async (req, res) => {
    const result = await quoteRequest_services_1.QuoteRequestServices.remove((0, getParams_1.getParam)(req.params.id), actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: quoteRequest_constant_1.QuoteRequestMessages.DELETED,
        data: result,
    });
});
exports.QuoteRequestControllers = {
    create,
    getAll,
    getStats,
    getById,
    update,
    convertToCustomer,
    remove,
};
