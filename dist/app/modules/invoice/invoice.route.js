"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const invoice_controller_1 = require("./invoice.controller");
const invoice_validation_1 = require("./invoice.validation");
const router = express_1.default.Router();
// Create an invoice for a shipment (draft, or issued with issue: true)
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(invoice_validation_1.createInvoiceSchema), invoice_controller_1.InvoiceControllers.createInvoice);
// Get all invoices with pagination, search, filters and totals
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(invoice_validation_1.getAllInvoicesSchema), invoice_controller_1.InvoiceControllers.getAllInvoices);
// Get invoice details by ID (items and payments)
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(invoice_validation_1.invoiceIdParamSchema), invoice_controller_1.InvoiceControllers.getInvoiceById);
// Edit a draft invoice
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(invoice_validation_1.updateInvoiceSchema), invoice_controller_1.InvoiceControllers.updateInvoice);
// Issue a draft invoice
router.patch("/:id/issue", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(invoice_validation_1.invoiceIdParamSchema), invoice_controller_1.InvoiceControllers.issueInvoice);
// Cancel an invoice that has no payments
router.patch("/:id/cancel", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(invoice_validation_1.cancelInvoiceSchema), invoice_controller_1.InvoiceControllers.cancelInvoice);
// Delete a draft invoice
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(invoice_validation_1.invoiceIdParamSchema), invoice_controller_1.InvoiceControllers.deleteInvoice);
exports.InvoiceRoutes = router;
