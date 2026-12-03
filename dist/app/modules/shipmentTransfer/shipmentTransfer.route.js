"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShipmentTransferRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const shipmentTransfer_controller_1 = require("./shipmentTransfer.controller");
const shipmentTransfer_validation_1 = require("./shipmentTransfer.validation");
const router = express_1.default.Router();
// Dispatch a shipment to another branch / hub
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipmentTransfer_validation_1.createTransferSchema), shipmentTransfer_controller_1.ShipmentTransferControllers.createTransfer);
// Get all transfers with pagination, search and filters
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipmentTransfer_validation_1.getAllTransfersSchema), shipmentTransfer_controller_1.ShipmentTransferControllers.getAllTransfers);
// Get transfer details by ID
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipmentTransfer_validation_1.transferIdParamSchema), shipmentTransfer_controller_1.ShipmentTransferControllers.getTransferById);
// Correct reference / notes while the transfer is on the way
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipmentTransfer_validation_1.updateTransferSchema), shipmentTransfer_controller_1.ShipmentTransferControllers.updateTransfer);
// Receiving branch confirms arrival
router.patch("/:id/receive", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipmentTransfer_validation_1.receiveTransferSchema), shipmentTransfer_controller_1.ShipmentTransferControllers.receiveTransfer);
// Cancel a transfer that was sent by mistake
router.patch("/:id/cancel", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(shipmentTransfer_validation_1.cancelTransferSchema), shipmentTransfer_controller_1.ShipmentTransferControllers.cancelTransfer);
// Delete a cancelled transfer
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(shipmentTransfer_validation_1.transferIdParamSchema), shipmentTransfer_controller_1.ShipmentTransferControllers.deleteTransfer);
exports.ShipmentTransferRoutes = router;
