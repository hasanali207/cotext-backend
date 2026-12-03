"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WarehouseLocationControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const warehouseLocation_constant_1 = require("./warehouseLocation.constant");
const warehouseLocation_services_1 = require("./warehouseLocation.services");
// ===============================
// CREATE WAREHOUSE LOCATION
// ===============================
const createWarehouseLocation = (0, catchAsync_1.default)(async (req, res) => {
    const result = await warehouseLocation_services_1.WarehouseLocationServices.createWarehouseLocation(req.body, { id: req.user.id, role: req.user.role });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: warehouseLocation_constant_1.WarehouseLocationMessages.CREATED,
        data: result,
    });
});
// ===============================
// GET ALL WAREHOUSE LOCATIONS
// ===============================
const getAllWarehouseLocations = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...warehouseLocation_constant_1.WAREHOUSE_LOCATION_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await warehouseLocation_services_1.WarehouseLocationServices.getAllWarehouseLocations(params, options);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: warehouseLocation_constant_1.WarehouseLocationMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
// ===============================
// GET WAREHOUSE LOCATION BY ID
// ===============================
const getWarehouseLocationById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await warehouseLocation_services_1.WarehouseLocationServices.getWarehouseLocationById(id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: warehouseLocation_constant_1.WarehouseLocationMessages.RETRIEVED,
        data: result,
    });
});
// ===============================
// UPDATE WAREHOUSE LOCATION
// ===============================
const updateWarehouseLocation = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await warehouseLocation_services_1.WarehouseLocationServices.updateWarehouseLocation(id, req.body, { id: req.user.id, role: req.user.role });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: warehouseLocation_constant_1.WarehouseLocationMessages.UPDATED,
        data: result,
    });
});
// ===============================
// DELETE WAREHOUSE LOCATION
// ===============================
const deleteWarehouseLocation = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await warehouseLocation_services_1.WarehouseLocationServices.deleteWarehouseLocation(id, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: warehouseLocation_constant_1.WarehouseLocationMessages.DELETED,
        data: result,
    });
});
exports.WarehouseLocationControllers = {
    createWarehouseLocation,
    getAllWarehouseLocations,
    getWarehouseLocationById,
    updateWarehouseLocation,
    deleteWarehouseLocation,
};
