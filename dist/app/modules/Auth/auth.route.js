"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const auth_controller_1 = require("./auth.controller");
// Tip: put a rate limiter (e.g. express-rate-limit, 5-10 requests / 15 min per IP)
// on /login, /forgot-password, /reset-password and /customer-signup.
const router = express_1.default.Router();
// ===============================
// AUTH
// ===============================
router.post("/login", auth_controller_1.AuthController.loginUser);
router.post("/refresh-token", auth_controller_1.AuthController.refreshToken);
router.post("/logout", auth_controller_1.AuthController.logout);
// ===============================
// PASSWORD
// ===============================
router.patch("/change-password", (0, auth_1.default)(), auth_controller_1.AuthController.changePassword);
// public: email a reset link
router.post("/forgot-password", auth_controller_1.AuthController.forgotPassword);
// public: set a new password from an emailed link (reset or customer invite)
router.post("/reset-password", auth_controller_1.AuthController.resetPassword);
// ===============================
// CUSTOMER PORTAL
// ===============================
// public (website /register): existing customer asks for access with their email
router.post("/customer-signup", auth_controller_1.AuthController.customerSignup);
// staff: send a customer the portal invite  body: { customerId }
router.post("/invite-customer", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), auth_controller_1.AuthController.inviteCustomer);
// ===============================
// DEVICES / SESSIONS
// ===============================
router.get("/my-devices", (0, auth_1.default)(), auth_controller_1.AuthController.getMyDevices);
router.delete("/remove-device/:id", (0, auth_1.default)(), auth_controller_1.AuthController.removeDevice);
router.post("/logout-all-devices", (0, auth_1.default)(), auth_controller_1.AuthController.logoutFromAllDevices);
exports.AuthRoutes = router;
