"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebsiteControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const website_constant_1 = require("./website.constant");
const website_service_1 = require("./website.service");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
const getPublic = (0, catchAsync_1.default)(async (req, res) => {
    const result = await website_service_1.WebsiteServices.getPublic(req.query.locale);
    // browsers / CDNs may keep it for a minute; the website also caches it (see lib/website.ts)
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    (0, sendResponse_1.default)(res, { statusCode: http_status_1.default.OK, success: true, message: website_constant_1.WebsiteMessages.PUBLIC, data: result });
});
const getAdmin = (0, catchAsync_1.default)(async (_req, res) => {
    const result = await website_service_1.WebsiteServices.getAdmin();
    (0, sendResponse_1.default)(res, { statusCode: http_status_1.default.OK, success: true, message: website_constant_1.WebsiteMessages.ADMIN, data: result });
});
const updateSettings = (0, catchAsync_1.default)(async (req, res) => {
    const result = await website_service_1.WebsiteServices.updateSettings(req.body ?? {}, actorOf(req));
    (0, sendResponse_1.default)(res, { statusCode: http_status_1.default.OK, success: true, message: website_constant_1.WebsiteMessages.SETTINGS_SAVED, data: result });
});
const upsertSection = (0, catchAsync_1.default)(async (req, res) => {
    const result = await website_service_1.WebsiteServices.upsertSection(String(req.params.key), req.query.locale, req.body ?? {}, actorOf(req));
    (0, sendResponse_1.default)(res, { statusCode: http_status_1.default.OK, success: true, message: website_constant_1.WebsiteMessages.SECTION_SAVED, data: result });
});
const resetSection = (0, catchAsync_1.default)(async (req, res) => {
    await website_service_1.WebsiteServices.resetSection(String(req.params.key), req.query.locale, actorOf(req));
    (0, sendResponse_1.default)(res, { statusCode: http_status_1.default.OK, success: true, message: website_constant_1.WebsiteMessages.SECTION_RESET, data: null });
});
const uploadMedia = (0, catchAsync_1.default)(async (req, res) => {
    // with app.set("trust proxy", 1) this is the public https://api... address
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const result = await website_service_1.WebsiteServices.uploadMedia(req.file, req.body?.alt, baseUrl, actorOf(req));
    (0, sendResponse_1.default)(res, { statusCode: http_status_1.default.CREATED, success: true, message: website_constant_1.WebsiteMessages.MEDIA_UPLOADED, data: result });
});
const listMedia = (0, catchAsync_1.default)(async (_req, res) => {
    const result = await website_service_1.WebsiteServices.listMedia();
    (0, sendResponse_1.default)(res, { statusCode: http_status_1.default.OK, success: true, message: website_constant_1.WebsiteMessages.MEDIA_LIST, data: result });
});
const deleteMedia = (0, catchAsync_1.default)(async (req, res) => {
    await website_service_1.WebsiteServices.deleteMedia(String(req.params.id), actorOf(req));
    (0, sendResponse_1.default)(res, { statusCode: http_status_1.default.OK, success: true, message: website_constant_1.WebsiteMessages.MEDIA_DELETED, data: null });
});
exports.WebsiteControllers = {
    getPublic,
    getAdmin,
    updateSettings,
    upsertSection,
    resetSection,
    uploadMedia,
    listMedia,
    deleteMedia,
};
