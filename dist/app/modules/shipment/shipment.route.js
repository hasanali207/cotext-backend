"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShipmentRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const shipment_controller_1 = require("./shipment.controller");
const shipment_validation_1 = require("./shipment.validation");
const router = express_1.default.Router();
// Create shipment (booked, or draft with saveAsDraft: true)
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipment_validation_1.createShipmentSchema), shipment_controller_1.ShipmentControllers.createShipment);
// Get all shipments with pagination, search and filters
// (driver: shipments of their deliveries; customer: their own, without internal fields)
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF, client_1.UserRole.CUSTOMER, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(shipment_validation_1.getAllShipmentsSchema), shipment_controller_1.ShipmentControllers.getAllShipments);
// Scan screen: find by tracking number, manual reference or package barcode
router.get("/lookup/:code", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(shipment_validation_1.shipmentLookupSchema), shipment_controller_1.ShipmentControllers.lookupShipment);
// Get shipment details by ID (packages, tracking history, charges, invoices)
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF, client_1.UserRole.CUSTOMER, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(shipment_validation_1.shipmentIdParamSchema), shipment_controller_1.ShipmentControllers.getShipmentById);
// Update shipment details
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipment_validation_1.updateShipmentSchema), shipment_controller_1.ShipmentControllers.updateShipment);
// Book a draft shipment
router.patch("/:id/book", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipment_validation_1.shipmentIdParamSchema), shipment_controller_1.ShipmentControllers.bookShipment);
// Confirm a booked shipment
router.patch("/:id/confirm", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(shipment_validation_1.shipmentIdParamSchema), shipment_controller_1.ShipmentControllers.confirmShipment);
// Update shipment status (adds a tracking event)
router.patch("/:id/status", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipment_validation_1.updateShipmentStatusSchema), shipment_controller_1.ShipmentControllers.updateShipmentStatus);
// Cancel shipment
router.patch("/:id/cancel", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(shipment_validation_1.cancelShipmentSchema), shipment_controller_1.ShipmentControllers.cancelShipment);
// Delete shipment (drafts only)
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(shipment_validation_1.shipmentIdParamSchema), shipment_controller_1.ShipmentControllers.deleteShipment);
exports.ShipmentRoutes = router;
