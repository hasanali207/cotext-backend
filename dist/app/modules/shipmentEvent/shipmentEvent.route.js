"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShipmentEventRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const shipmentEvent_controller_1 = require("./shipmentEvent.controller");
const shipmentEvent_validation_1 = require("./shipmentEvent.validation");
const router = express_1.default.Router();
// Scan screen: one code -> status update
router.post("/scan", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipmentEvent_validation_1.scanShipmentSchema), shipmentEvent_controller_1.ShipmentEventControllers.scanShipment);
// Scan screen: many codes -> same status update
router.post("/scan/bulk", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipmentEvent_validation_1.bulkScanSchema), shipmentEvent_controller_1.ShipmentEventControllers.bulkScan);
// Add a note-only event to a shipment's history
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipmentEvent_validation_1.createShipmentEventSchema), shipmentEvent_controller_1.ShipmentEventControllers.createShipmentEvent);
// Get all events with pagination, search and filters
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(shipmentEvent_validation_1.getAllShipmentEventsSchema), shipmentEvent_controller_1.ShipmentEventControllers.getAllShipmentEvents);
// Get event details by ID
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(shipmentEvent_validation_1.shipmentEventIdParamSchema), shipmentEvent_controller_1.ShipmentEventControllers.getShipmentEventById);
// Correct an event's wording or visibility (history itself is never deleted)
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipmentEvent_validation_1.updateShipmentEventSchema), shipmentEvent_controller_1.ShipmentEventControllers.updateShipmentEvent);
exports.ShipmentEventRoutes = router;
