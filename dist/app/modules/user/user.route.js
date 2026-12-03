"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRoutes = void 0;
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const roles_1 = require("../rbac/roles");
const user_controller_1 = require("./user.controller");
const router = express_1.default.Router();
// role groups live in modules/rbac/roles.ts
const EVERYONE = roles_1.ALL_ROLES;
// Own profile: every role. (Declared before "/:id" so "profile" is never read as an id.)
router.get("/profile/me", (0, auth_1.default)(...EVERYONE), user_controller_1.userController.getMyProfile);
router.patch("/profile/me", (0, auth_1.default)(...EVERYONE), user_controller_1.userController.updateMyProfile);
router.patch("/me/password", (0, auth_1.default)(...EVERYONE), user_controller_1.userController.changeMyPassword);
// Staff accounts: owner and admin (only an owner can manage owners).
// Customer logins are created with POST /auth/invite-customer, not here.
router.get("/", (0, auth_1.default)(...roles_1.MANAGERS), user_controller_1.userController.getAllUsers);
router.post("/", (0, auth_1.default)(...roles_1.MANAGERS), user_controller_1.userController.create);
router.get("/:id", (0, auth_1.default)(...roles_1.MANAGERS), user_controller_1.userController.getById);
router.patch("/:id", (0, auth_1.default)(...roles_1.MANAGERS), user_controller_1.userController.update);
router.patch("/:id/status", (0, auth_1.default)(...roles_1.MANAGERS), user_controller_1.userController.setActive);
exports.userRoutes = router;
