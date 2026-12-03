"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.packageExceptionSchema = exports.movePackageSchema = exports.updatePackageSchema = exports.packageLookupSchema = exports.packageIdParamSchema = exports.getAllPackagesSchema = exports.createPackageSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
const package_constant_1 = require("./package.constant");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const optionalText = (max = 255) => zod_1.z.string().trim().max(max).optional();
const measure = (label, max = 1000000) => zod_1.z
    .number({ error: `${label} must be a number` })
    .min(0, `${label} cannot be negative`)
    .max(max, `${label} is too large`);
const quantity = zod_1.z
    .number({ error: "Quantity must be a number" })
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(100000, "Quantity is too large");
const packageStatusSchema = zod_1.z.enum(client_1.PackageStatus, {
    error: "status must be NORMAL, DAMAGED, MISSING or REPACKED",
});
const pageQuery = {
    page: zod_1.z.string().regex(/^\d+$/, "page must be a number").optional(),
    limit: zod_1.z.string().regex(/^\d+$/, "limit must be a number").optional(),
};
// ===============================
// CREATE (one package, or several identical ones with `copies`)
// ===============================
exports.createPackageSchema = zod_1.z.object({
    body: zod_1.z.object({
        shipmentId: stringField("Shipment").trim().min(1, "Shipment is required"),
        packageType: optionalText(60),
        quantity: quantity.optional(),
        weight: measure("Weight"),
        length: measure("Length", 100000).optional(),
        width: measure("Width", 100000).optional(),
        height: measure("Height", 100000).optional(),
        contentsDescription: optionalText(255),
        locationId: zod_1.z.string().trim().min(1).optional(),
        copies: zod_1.z
            .number({ error: "Copies must be a number" })
            .int("Copies must be a whole number")
            .min(1, "Copies must be at least 1")
            .max(package_constant_1.MAX_PACKAGE_COPIES, `At most ${package_constant_1.MAX_PACKAGE_COPIES} copies at once`)
            .optional(),
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllPackagesSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        shipmentId: zod_1.z.string().optional(),
        status: packageStatusSchema.optional(),
        locationId: zod_1.z.string().optional(),
        branchId: zod_1.z.string().optional(),
        ...pageQuery,
        sortBy: zod_1.z.string().optional(),
        sortOrder: zod_1.z
            .enum(["asc", "desc"], { error: "sortOrder must be asc or desc" })
            .optional(),
    }),
});
// ===============================
// GET BY ID / DELETE (params)
// ===============================
exports.packageIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Package id is required"),
    }),
});
// ===============================
// LOOKUP by barcode
// ===============================
exports.packageLookupSchema = zod_1.z.object({
    params: zod_1.z.object({
        code: zod_1.z.string().trim().min(3, "Enter a package barcode"),
    }),
});
// ===============================
// UPDATE
// ===============================
exports.updatePackageSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Package id is required"),
    }),
    body: zod_1.z
        .object({
        packageType: optionalText(60),
        quantity: quantity.optional(),
        weight: measure("Weight").optional(),
        // null clears the value
        length: measure("Length", 100000).nullable().optional(),
        width: measure("Width", 100000).nullable().optional(),
        height: measure("Height", 100000).nullable().optional(),
        contentsDescription: optionalText(255),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
// ===============================
// MOVE (store in / remove from a warehouse location)
// ===============================
exports.movePackageSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Package id is required"),
    }),
    body: zod_1.z.object({
        // null removes the package from its current location
        locationId: zod_1.z.string().trim().min(1, "locationId is required").nullable(),
    }),
});
// ===============================
// EXCEPTION (damaged / missing / repacked, or NORMAL = resolved)
// ===============================
exports.packageExceptionSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Package id is required"),
    }),
    body: zod_1.z.object({
        type: packageStatusSchema,
        description: optionalText(500),
    }),
});
