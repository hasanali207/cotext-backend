"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountRequestRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const accountRequest_controller_1 = require("./accountRequest.controller");
const accountRequest_validation_1 = require("./accountRequest.validation");
const router = express_1.default.Router();
// Public: "Open a business account" form on the website.
// Tip: add a rate limiter here too (e.g. express-rate-limit, 5 per hour per IP).
router.post("/", (0, validateRequest_1.default)(accountRequest_validation_1.createAccountRequestSchema), accountRequest_controller_1.AccountRequestControllers.create);
// Staff review: owner and admin
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(accountRequest_validation_1.listAccountRequestsSchema), accountRequest_controller_1.AccountRequestControllers.getAll);
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(accountRequest_validation_1.accountRequestIdSchema), accountRequest_controller_1.AccountRequestControllers.getById);
router.post("/:id/approve", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(accountRequest_validation_1.approveAccountRequestSchema), accountRequest_controller_1.AccountRequestControllers.approve);
router.post("/:id/reject", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(accountRequest_validation_1.rejectAccountRequestSchema), accountRequest_controller_1.AccountRequestControllers.reject);
exports.AccountRequestRoutes = router;
