"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PackageControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const package_constant_1 = require("./package.constant");
const package_services_1 = require("./package.services");
const actorOf = (req) => ({ id: req.user.id, role: req.user.role });
// ===============================
// CREATE PACKAGE(S)
// ===============================
const createPackages = (0, catchAsync_1.default)(async (req, res) => {
    const result = await package_services_1.PackageServices.createPackages(req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: package_constant_1.PackageMessages.CREATED,
        data: result,
    });
});
// ===============================
// GET ALL PACKAGES
// ===============================
const getAllPackages = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...package_constant_1.PACKAGE_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await package_services_1.PackageServices.getAllPackages(params, options, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: package_constant_1.PackageMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
// ===============================
// GET PACKAGE BY ID
// ===============================
const getPackageById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await package_services_1.PackageServices.getPackageById(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: package_constant_1.PackageMessages.RETRIEVED,
        data: result,
    });
});
// ===============================
// LOOKUP PACKAGE BY BARCODE
// ===============================
const lookupPackage = (0, catchAsync_1.default)(async (req, res) => {
    const code = (0, getParams_1.getParam)(req.params.code);
    const result = await package_services_1.PackageServices.lookupPackage(code, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: package_constant_1.PackageMessages.LOOKUP,
        data: result,
    });
});
// ===============================
// UPDATE PACKAGE
// ===============================
const updatePackage = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await package_services_1.PackageServices.updatePackage(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: package_constant_1.PackageMessages.UPDATED,
        data: result,
    });
});
// ===============================
// MOVE PACKAGE (warehouse location)
// ===============================
const movePackage = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await package_services_1.PackageServices.movePackage(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: package_constant_1.PackageMessages.MOVED,
        data: result,
    });
});
// ===============================
// RECORD PACKAGE EXCEPTION
// ===============================
const recordPackageException = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await package_services_1.PackageServices.recordPackageException(id, req.body, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: package_constant_1.PackageMessages.EXCEPTION_RECORDED,
        data: result,
    });
});
// ===============================
// DELETE PACKAGE
// ===============================
const deletePackage = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await package_services_1.PackageServices.deletePackage(id, actorOf(req));
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: package_constant_1.PackageMessages.DELETED,
        data: result,
    });
});
exports.PackageControllers = {
    createPackages,
    getAllPackages,
    getPackageById,
    lookupPackage,
    updatePackage,
    movePackage,
    recordPackageException,
    deletePackage,
};
