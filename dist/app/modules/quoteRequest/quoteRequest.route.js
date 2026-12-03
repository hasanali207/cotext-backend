"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuoteRequestRoutes = void 0;
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const roles_1 = require("../rbac/roles");
const quoteRequest_controller_1 = require("./quoteRequest.controller");
const quoteRequest_rateLimit_1 = require("./quoteRequest.rateLimit");
const quoteRequest_validation_1 = require("./quoteRequest.validation");
const router = express_1.default.Router();
// Public: "Obtenez une cotation" form on the website
router.post("/", quoteRequest_rateLimit_1.quoteRateLimit, (0, validateRequest_1.default)(quoteRequest_validation_1.createQuoteRequestSchema), quoteRequest_controller_1.QuoteRequestControllers.create);
// Staff: numbers for the dashboard (declared before "/:id")
router.get("/stats", (0, auth_1.default)(...roles_1.SALES), quoteRequest_controller_1.QuoteRequestControllers.getStats);
// Staff: list with search, filters and pagination
router.get("/", (0, auth_1.default)(...roles_1.SALES), (0, validateRequest_1.default)(quoteRequest_validation_1.listQuoteRequestsSchema), quoteRequest_controller_1.QuoteRequestControllers.getAll);
router.get("/:id", (0, auth_1.default)(...roles_1.SALES), (0, validateRequest_1.default)(quoteRequest_validation_1.quoteRequestIdSchema), quoteRequest_controller_1.QuoteRequestControllers.getById);
// Staff: status, price, notes, assignee
router.patch("/:id", (0, auth_1.default)(...roles_1.SALES), (0, validateRequest_1.default)(quoteRequest_validation_1.updateQuoteRequestSchema), quoteRequest_controller_1.QuoteRequestControllers.update);
// Operations: create the customer (or link an existing one)
router.post("/:id/convert", (0, auth_1.default)(...roles_1.OPERATIONS), (0, validateRequest_1.default)(quoteRequest_validation_1.convertQuoteRequestSchema), quoteRequest_controller_1.QuoteRequestControllers.convertToCustomer);
// Owner / admin: delete spam or test entries
router.delete("/:id", (0, auth_1.default)(...roles_1.MANAGERS), (0, validateRequest_1.default)(quoteRequest_validation_1.quoteRequestIdSchema), quoteRequest_controller_1.QuoteRequestControllers.remove);
exports.QuoteRequestRoutes = router;
