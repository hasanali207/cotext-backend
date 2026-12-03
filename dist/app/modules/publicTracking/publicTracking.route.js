"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PublicTrackingRoutes = void 0;
const express_1 = __importDefault(require("express"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const publicTracking_controller_1 = require("./publicTracking.controller");
const publicTracking_rateLimit_1 = require("./publicTracking.rateLimit");
const publicTracking_validation_1 = require("./publicTracking.validation");
const router = express_1.default.Router();
// PUBLIC routes: no auth() here on purpose. Both are rate limited per IP.
// Branding + status flow for the tracking page
router.get("/config", publicTracking_rateLimit_1.trackingRateLimit, publicTracking_controller_1.PublicTrackingControllers.getTrackingConfig);
// Track by tracking number or package barcode
router.get("/:number", publicTracking_rateLimit_1.trackingRateLimit, (0, validateRequest_1.default)(publicTracking_validation_1.trackShipmentSchema), publicTracking_controller_1.PublicTrackingControllers.trackShipment);
exports.PublicTrackingRoutes = router;
