"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BranchControllers = void 0;
const http_status_1 = __importDefault(require("http-status"));
const getParams_1 = require("../../../helpers/getParams");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const pick_1 = __importDefault(require("../../../shared/pick"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const branch_constant_1 = require("./branch.constant");
const branch_services_1 = require("./branch.services");
// ===============================
// CREATE BRANCH
// ===============================
const createBranch = (0, catchAsync_1.default)(async (req, res) => {
    if (!req.user) {
        throw new ApiErrors_1.default(http_status_1.default.UNAUTHORIZED, "Authenticated user not found!");
    }
    const result = await branch_services_1.BranchServices.createBranch(req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.CREATED,
        success: true,
        message: branch_constant_1.BranchMessages.CREATED,
        data: result,
    });
});
// ===============================
// GET ALL BRANCHES
// ===============================
const getAllBranches = (0, catchAsync_1.default)(async (req, res) => {
    const params = (0, pick_1.default)(req.query, [...branch_constant_1.BRANCH_FILTERABLE_FIELDS]);
    const options = (0, pick_1.default)(req.query, ["page", "limit", "sortBy", "sortOrder"]);
    const result = await branch_services_1.BranchServices.getAllBranches(params, options);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: branch_constant_1.BranchMessages.RETRIEVED_ALL,
        meta: result.meta,
        data: result.data,
    });
});
// ===============================
// GET BRANCH BY ID
// ===============================
const getBranchById = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await branch_services_1.BranchServices.getBranchById(id);
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: branch_constant_1.BranchMessages.RETRIEVED,
        data: result,
    });
});
// ===============================
// UPDATE BRANCH
// ===============================
const updateBranch = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await branch_services_1.BranchServices.updateBranch(id, req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: branch_constant_1.BranchMessages.UPDATED,
        data: result,
    });
});
// ===============================
// DELETE BRANCH
// ===============================
const deleteBranch = (0, catchAsync_1.default)(async (req, res) => {
    const id = (0, getParams_1.getParam)(req.params.id);
    const result = await branch_services_1.BranchServices.deleteBranch(id, {
        id: req.user.id,
        role: req.user.role,
    });
    (0, sendResponse_1.default)(res, {
        statusCode: http_status_1.default.OK,
        success: true,
        message: branch_constant_1.BranchMessages.DELETED,
        data: result,
    });
});
exports.BranchControllers = {
    createBranch,
    getAllBranches,
    getBranchById,
    updateBranch,
    deleteBranch,
};
