"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeliveryRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const delivery_controller_1 = require("./delivery.controller");
const delivery_validation_1 = require("./delivery.validation");
const router = express_1.default.Router();
// Assign a delivery to delivery staff or a delivery partner
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(delivery_validation_1.createDeliverySchema), delivery_controller_1.DeliveryControllers.createDelivery);
// Get all deliveries (delivery staff only see their own)
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF), (0, validateRequest_1.default)(delivery_validation_1.getAllDeliveriesSchema), delivery_controller_1.DeliveryControllers.getAllDeliveries);
// Counts per status
router.get("/summary", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF), delivery_controller_1.DeliveryControllers.getDeliverySummary);
// Active delivery staff for the assign dropdown
router.get("/drivers", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(delivery_validation_1.getDriversSchema), delivery_controller_1.DeliveryControllers.getDrivers);
// Get delivery details by ID (attempts and proof of delivery)
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF), (0, validateRequest_1.default)(delivery_validation_1.deliveryIdParamSchema), delivery_controller_1.DeliveryControllers.getDeliveryById);
// Change driver, partner, vehicle, planned date or notes
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(delivery_validation_1.updateDeliverySchema), delivery_controller_1.DeliveryControllers.updateDelivery);
// Out for delivery (also to try again after a failed attempt)
router.patch("/:id/start", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF), (0, validateRequest_1.default)(delivery_validation_1.deliveryIdParamSchema), delivery_controller_1.DeliveryControllers.startDelivery);
// Record a delivery attempt: success with proof, or failure with a reason
router.post("/:id/attempts", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF), (0, validateRequest_1.default)(delivery_validation_1.deliveryAttemptSchema), delivery_controller_1.DeliveryControllers.recordAttempt);
// Cancel a delivery that is not finished
router.patch("/:id/cancel", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(delivery_validation_1.cancelDeliverySchema), delivery_controller_1.DeliveryControllers.cancelDelivery);
// Delete a delivery that was never attempted
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(delivery_validation_1.deliveryIdParamSchema), delivery_controller_1.DeliveryControllers.deleteDelivery);
exports.DeliveryRoutes = router;
