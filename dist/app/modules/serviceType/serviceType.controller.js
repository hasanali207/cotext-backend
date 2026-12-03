"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServiceTypeControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const serviceType_constant_1 = require("./serviceType.constant");
const serviceType_services_1 = require("./serviceType.services");
// ===============================
// CREATE SERVICE TYPE
// ===============================
const createServiceType = (0, catchAsync_1.default)(async (req, res) => {
    const result = await serviceType_services_1.ServiceTypeServices.createServiceType(req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: serviceType_constant_1.ServiceTypeMessages.CREATED,
        data: result,
    });
});
// ===============================
// GET ALL SERVICE TYPES
// ===============================
const getAllServiceTypes = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...serviceType_constant_1.SERVICE_TYPE_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await serviceType_services_1.ServiceTypeServices.getAllServiceTypes(params, options);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: serviceType_constant_1.ServiceTypeMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
// ===============================
// GET SERVICE TYPE BY ID
// ===============================
const getServiceTypeById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await serviceType_services_1.ServiceTypeServices.getServiceTypeById(id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: serviceType_constant_1.ServiceTypeMessages.RETRIEVED,
        data: result,
    });
});
// ===============================
// UPDATE SERVICE TYPE
// ===============================
const updateServiceType = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await serviceType_services_1.ServiceTypeServices.updateServiceType(id, req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: serviceType_constant_1.ServiceTypeMessages.UPDATED,
        data: result,
    });
});
// ===============================
// DELETE SERVICE TYPE
// ===============================
const deleteServiceType = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await serviceType_services_1.ServiceTypeServices.deleteServiceType(id, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: serviceType_constant_1.ServiceTypeMessages.DELETED,
        data: result,
    });
});
// ===============================
// CALCULATE CHARGE
// ===============================
const calculateCharge = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await serviceType_services_1.ServiceTypeServices.calculateCharge(id, req.body);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: serviceType_constant_1.ServiceTypeMessages.CALCULATED,
        data: result,
    });
});
exports.ServiceTypeControllers = {
    createServiceType,
    getAllServiceTypes,
    getServiceTypeById,
    updateServiceType,
    deleteServiceType,
    calculateCharge,
};
