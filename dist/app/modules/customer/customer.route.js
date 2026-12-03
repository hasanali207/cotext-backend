"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomerRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const customer_controller_1 = require("./customer.controller");
const customer_validation_1 = require("./customer.validation");
const router = express_1.default.Router();
// Create customer (sender / receiver profile)
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(customer_validation_1.createCustomerSchema), customer_controller_1.CustomerControllers.createCustomer);
// Get all customers with pagination, search and filters
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(customer_validation_1.getAllCustomersSchema), customer_controller_1.CustomerControllers.getAllCustomers);
// Get customer shipment history (sent + received)
router.get("/:id/shipments", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(customer_validation_1.customerShipmentsSchema), customer_controller_1.CustomerControllers.getCustomerShipments);
// Get customer details by ID
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(customer_validation_1.customerIdParamSchema), customer_controller_1.CustomerControllers.getCustomerById);
// Update customer
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(customer_validation_1.updateCustomerSchema), customer_controller_1.CustomerControllers.updateCustomer);
// Delete customer (blocked if the customer has shipments, invoices or a portal account)
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN), (0, validateRequest_1.default)(customer_validation_1.customerIdParamSchema), customer_controller_1.CustomerControllers.deleteCustomer);
exports.CustomerRoutes = router;
