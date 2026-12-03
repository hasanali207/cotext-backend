"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WarehouseLocationRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const warehouseLocation_controller_1 = require("./warehouseLocation.controller");
const warehouseLocation_validation_1 = require("./warehouseLocation.validation");
const router = express_1.default.Router();
// Create bin / shelf location inside a branch or warehouse
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(warehouseLocation_validation_1.createWarehouseLocationSchema), warehouseLocation_controller_1.WarehouseLocationControllers.createWarehouseLocation);
// Get all locations with pagination, search and filters (branchId, isActive)
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(warehouseLocation_validation_1.getAllWarehouseLocationsSchema), warehouseLocation_controller_1.WarehouseLocationControllers.getAllWarehouseLocations);
// Get location details by ID
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(warehouseLocation_validation_1.warehouseLocationIdParamSchema), warehouseLocation_controller_1.WarehouseLocationControllers.getWarehouseLocationById);
// Update location (code, description, isActive)
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(warehouseLocation_validation_1.updateWarehouseLocationSchema), warehouseLocation_controller_1.WarehouseLocationControllers.updateWarehouseLocation);
// Delete location (blocked while packages are stored in it)
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(warehouseLocation_validation_1.warehouseLocationIdParamSchema), warehouseLocation_controller_1.WarehouseLocationControllers.deleteWarehouseLocation);
exports.WarehouseLocationRoutes = router;
