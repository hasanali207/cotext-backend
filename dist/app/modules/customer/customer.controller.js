"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomerControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const customer_constant_1 = require("./customer.constant");
const customer_services_1 = require("./customer.services");
// ===============================
// CREATE CUSTOMER
// ===============================
const createCustomer = (0, catchAsync_1.default)(async (req, res) => {
    const result = await customer_services_1.CustomerServices.createCustomer(req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: customer_constant_1.CustomerMessages.CREATED,
        data: result,
    });
});
// ===============================
// GET ALL CUSTOMERS
// ===============================
const getAllCustomers = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...customer_constant_1.CUSTOMER_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await customer_services_1.CustomerServices.getAllCustomers(params, options);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: customer_constant_1.CustomerMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
// ===============================
// GET CUSTOMER BY ID
// ===============================
const getCustomerById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await customer_services_1.CustomerServices.getCustomerById(id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: customer_constant_1.CustomerMessages.RETRIEVED,
        data: result,
    });
});
// ===============================
// GET CUSTOMER SHIPMENT HISTORY
// ===============================
const getCustomerShipments = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const options = (0, pick_1.default)(req.query, ["page", "limit"]);
    const result = await customer_services_1.CustomerServices.getCustomerShipments(id, options);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: customer_constant_1.CustomerMessages.SHIPMENTS_RETRIEVED,
        meta: result.meta,
        data: result.data,
    });
});
// ===============================
// UPDATE CUSTOMER
// ===============================
const updateCustomer = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await customer_services_1.CustomerServices.updateCustomer(id, req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: customer_constant_1.CustomerMessages.UPDATED,
        data: result,
    });
});
// ===============================
// DELETE CUSTOMER
// ===============================
const deleteCustomer = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await customer_services_1.CustomerServices.deleteCustomer(id, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: customer_constant_1.CustomerMessages.DELETED,
        data: result,
    });
});
exports.CustomerControllers = {
    createCustomer,
    getAllCustomers,
    getCustomerById,
    getCustomerShipments,
    updateCustomer,
    deleteCustomer,
};
