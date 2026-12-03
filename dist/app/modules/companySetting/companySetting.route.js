"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompanySettingRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const companySetting_controller_1 = require("./companySetting.controller");
const companySetting_validation_1 = require("./companySetting.validation");
const router = express_1.default.Router();
// Public branding for the tracking page (no login, safe fields only)
router.get("/public", companySetting_controller_1.CompanySettingControllers.getPublicCompanySetting);
// Get company settings
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.DELIVERY_STAFF, client_1.UserRole.ACCOUNTANT), companySetting_controller_1.CompanySettingControllers.getCompanySetting);
// Update company settings (owner only)
router.patch("/", (0, auth_1.default)(client_1.UserRole.OWNER), (0, validateRequest_1.default)(companySetting_validation_1.updateCompanySettingSchema), companySetting_controller_1.CompanySettingControllers.updateCompanySetting);
exports.CompanySettingRoutes = router;
