"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChargeRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const charge_controller_1 = require("./charge.controller");
const charge_validation_1 = require("./charge.validation");
const router = express_1.default.Router();
// Add a charge (freight, handling, packaging, insurance, other) to a shipment
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(charge_validation_1.createChargeSchema), charge_controller_1.ChargeControllers.createCharge);
// Calculate freight, handling and insurance from the shipment's service type
router.post("/apply-service-pricing", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(charge_validation_1.applyServicePricingSchema), charge_controller_1.ChargeControllers.applyServicePricing);
// Get all charges with pagination, search and filters
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(charge_validation_1.getAllChargesSchema), charge_controller_1.ChargeControllers.getAllCharges);
// Get charge by ID
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(charge_validation_1.chargeIdParamSchema), charge_controller_1.ChargeControllers.getChargeById);
// Update a charge
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(charge_validation_1.updateChargeSchema), charge_controller_1.ChargeControllers.updateCharge);
// Delete a charge
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(charge_validation_1.chargeIdParamSchema), charge_controller_1.ChargeControllers.deleteCharge);
exports.ChargeRoutes = router;
