"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const notification_controller_1 = require("./notification.controller");
const notification_validation_1 = require("./notification.validation");
const router = express_1.default.Router();
// Send a notification for a shipment by hand
router.post("/send", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(notification_validation_1.sendNotificationSchema), notification_controller_1.NotificationControllers.sendNotification);
// Notification log with pagination, search, filters and status counts
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(notification_validation_1.getAllNotificationsSchema), notification_controller_1.NotificationControllers.getAllNotifications);
// One log entry (full message and error)
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(notification_validation_1.notificationIdParamSchema), notification_controller_1.NotificationControllers.getNotificationById);
// Try a failed message again
router.patch("/:id/retry", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(notification_validation_1.notificationIdParamSchema), notification_controller_1.NotificationControllers.retryNotification);
exports.NotificationRoutes = router;
