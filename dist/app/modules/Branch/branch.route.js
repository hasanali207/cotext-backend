"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BranchRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const branch_controller_1 = require("./branch.controller");
const branch_validation_1 = require("./branch.validation");
const router = express_1.default.Router();
// Create branch / hub / warehouse
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF), (0, validateRequest_1.default)(branch_validation_1.createBranchSchema), branch_controller_1.BranchControllers.createBranch);
// Get all branches with pagination, search and filters
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(branch_validation_1.getAllBranchesSchema), branch_controller_1.BranchControllers.getAllBranches);
// Get branch details by ID
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(branch_validation_1.branchIdParamSchema), branch_controller_1.BranchControllers.getBranchById);
// Update branch
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(branch_validation_1.updateBranchSchema), branch_controller_1.BranchControllers.updateBranch);
// Delete branch (blocked if the branch is already in use)
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(branch_validation_1.branchIdParamSchema), branch_controller_1.BranchControllers.deleteBranch);
exports.BranchRoutes = router;
