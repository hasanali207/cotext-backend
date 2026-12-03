"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const report_controller_1 = require("./report.controller");
const report_validation_1 = require("./report.validation");
const router = express_1.default.Router();
// Dashboard numbers (branch staff only see their own branch)
router.get("/dashboard", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(report_validation_1.dashboardSchema), report_controller_1.ReportControllers.dashboard);
// Search box: tracking number, barcode, customer, phone, city, booking date
router.get("/quick-search", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(report_validation_1.quickSearchSchema), report_controller_1.ReportControllers.quickSearch);
// Reports: owner and admin.
// CSV / PDF are built in the browser from these same endpoints
// (exceptions and outstanding take ?all=true to return every row instead of one page).
router.get("/shipments", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(report_validation_1.shipmentsReportSchema), report_controller_1.ReportControllers.shipmentsReport);
router.get("/exceptions", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(report_validation_1.exceptionsReportSchema), report_controller_1.ReportControllers.exceptionsReport);
router.get("/revenue", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(report_validation_1.revenueReportSchema), report_controller_1.ReportControllers.revenueReport);
router.get("/outstanding", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(report_validation_1.outstandingReportSchema), report_controller_1.ReportControllers.outstandingReport);
exports.ReportRoutes = router;
