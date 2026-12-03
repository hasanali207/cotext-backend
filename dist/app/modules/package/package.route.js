"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PackageRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const package_controller_1 = require("./package.controller");
const package_validation_1 = require("./package.validation");
const router = express_1.default.Router();
// Add a package to a shipment (use `copies` for several identical ones)
router.post("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(package_validation_1.createPackageSchema), package_controller_1.PackageControllers.createPackages);
// Get all packages with pagination, search and filters
router.get("/", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(package_validation_1.getAllPackagesSchema), package_controller_1.PackageControllers.getAllPackages);
// Scan screen: find a package by its barcode
router.get("/lookup/:code", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(package_validation_1.packageLookupSchema), package_controller_1.PackageControllers.lookupPackage);
// Get package details by ID (shipment, location, exception history)
router.get("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF, client_1.UserRole.ACCOUNTANT), (0, validateRequest_1.default)(package_validation_1.packageIdParamSchema), package_controller_1.PackageControllers.getPackageById);
// Update package details
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(package_validation_1.updatePackageSchema), package_controller_1.PackageControllers.updatePackage);
// Store the package in a warehouse location (null removes it)
router.patch("/:id/location", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(package_validation_1.movePackageSchema), package_controller_1.PackageControllers.movePackage);
// Report damaged / missing / repacked (NORMAL marks it resolved)
router.post("/:id/exceptions", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(package_validation_1.packageExceptionSchema), package_controller_1.PackageControllers.recordPackageException);
// Delete package
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.OWNER, client_1.UserRole.ADMIN, client_1.UserRole.BRANCH_STAFF), (0, validateRequest_1.default)(package_validation_1.packageIdParamSchema), package_controller_1.PackageControllers.deletePackage);
exports.PackageRoutes = router;
