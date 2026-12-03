"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServiceTypeRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const serviceType_controller_1 = require("./serviceType.controller");
const serviceType_validation_1 = require("./serviceType.validation");
const router = express_1.default.Router();
// Create service type with pricing rules
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(serviceType_validation_1.createServiceTypeSchema), serviceType_controller_1.ServiceTypeControllers.createServiceType);
// Get all service types with pagination, search and filters
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(serviceType_validation_1.getAllServiceTypesSchema), serviceType_controller_1.ServiceTypeControllers.getAllServiceTypes);
// Preview freight / handling / insurance for a weight and declared value
router.post("/:id/calculate", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(serviceType_validation_1.calculateChargeSchema), serviceType_controller_1.ServiceTypeControllers.calculateCharge);
// Get service type details by ID
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(serviceType_validation_1.serviceTypeIdParamSchema), serviceType_controller_1.ServiceTypeControllers.getServiceTypeById);
// Update service type
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(serviceType_validation_1.updateServiceTypeSchema), serviceType_controller_1.ServiceTypeControllers.updateServiceType);
// Delete service type (blocked if shipments already use it)
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(serviceType_validation_1.serviceTypeIdParamSchema), serviceType_controller_1.ServiceTypeControllers.deleteServiceType);
exports.ServiceTypeRoutes = router;
