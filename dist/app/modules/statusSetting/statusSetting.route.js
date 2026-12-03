"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatusSettingRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const statusSetting_controller_1 = require("./statusSetting.controller");
const statusSetting_validation_1 = require("./statusSetting.validation");
const router = express_1.default.Router();
// Public status flow for the tracking page (no login)
router.get("/public", statusSetting_controller_1.StatusSettingControllers.getPublicStatusFlow);
// Get all status settings (created automatically on first use)
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(statusSetting_validation_1.getAllStatusSettingsSchema), statusSetting_controller_1.StatusSettingControllers.getAllStatusSettings);
// Get status setting by ID
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(statusSetting_validation_1.statusSettingIdParamSchema), statusSetting_controller_1.StatusSettingControllers.getStatusSettingById);
// Reset one status back to its default label, color and order
router.patch("/:id/reset", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(statusSetting_validation_1.statusSettingIdParamSchema), statusSetting_controller_1.StatusSettingControllers.resetStatusSetting);
// Update label, public label, color, order, visibility, notifications
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(statusSetting_validation_1.updateStatusSettingSchema), statusSetting_controller_1.StatusSettingControllers.updateStatusSetting);
exports.StatusSettingRoutes = router;
