"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationTemplateRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const notificationTemplate_controller_1 = require("./notificationTemplate.controller");
const notificationTemplate_validation_1 = require("./notificationTemplate.validation");
const router = express_1.default.Router();
// Create a template for an event and channel
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(notificationTemplate_validation_1.createTemplateSchema), notificationTemplate_controller_1.NotificationTemplateControllers.createTemplate);
// Get all templates (the standard ones are created on first use)
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(notificationTemplate_validation_1.getAllTemplatesSchema), notificationTemplate_controller_1.NotificationTemplateControllers.getAllTemplates);
// Placeholders that can be used in a template
router.get("/placeholders", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), notificationTemplate_controller_1.NotificationTemplateControllers.getPlaceholders);
// Get template by ID
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(notificationTemplate_validation_1.templateIdParamSchema), notificationTemplate_controller_1.NotificationTemplateControllers.getTemplateById);
// Show how the template looks (nothing is sent)
router.post("/:id/preview", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(notificationTemplate_validation_1.previewTemplateSchema), notificationTemplate_controller_1.NotificationTemplateControllers.previewTemplate);
// Send a test message with sample data
router.post("/:id/test", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(notificationTemplate_validation_1.testTemplateSchema), notificationTemplate_controller_1.NotificationTemplateControllers.testTemplate);
// Update subject, body or active switch
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(notificationTemplate_validation_1.updateTemplateSchema), notificationTemplate_controller_1.NotificationTemplateControllers.updateTemplate);
// Delete a template
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(notificationTemplate_validation_1.templateIdParamSchema), notificationTemplate_controller_1.NotificationTemplateControllers.deleteTemplate);
exports.NotificationTemplateRoutes = router;
