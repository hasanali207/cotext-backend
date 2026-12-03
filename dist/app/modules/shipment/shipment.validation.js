"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelShipmentSchema = exports.updateShipmentStatusSchema = exports.updateShipmentSchema = exports.shipmentLookupSchema = exports.shipmentIdParamSchema = exports.getAllShipmentsSchema = exports.createShipmentSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const idField = (label) => stringField(label).trim().min(1, `${label} is required`);
const requiredText = (label, min, max) => stringField(label)
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);
const optionalText = (max = 255) => zod_1.z.string().trim().max(max).optional();
const dateString = (label) => zod_1.z
    .string({ error: `${label} must be a date` })
    .refine((value) => !Number.isNaN(Date.parse(value)), {
    error: `${label} must be a valid date`,
});
const quantity = (label, max = 999999999) => zod_1.z
    .number({ error: `${label} must be a number` })
    .min(0, `${label} cannot be negative`)
    .max(max, `${label} is too large`);
const currency = zod_1.z
    .string({ error: "Currency must be a string" })
    .trim()
    .regex(/^[A-Za-z]{3}$/, "Currency must be a 3-letter code, e.g. USD");
const cargoModeSchema = zod_1.z.enum(client_1.CargoMode, {
    error: "cargoMode must be AIR, SEA, ROAD or MULTIMODAL",
});
const shipmentStatusSchema = zod_1.z.enum(client_1.ShipmentStatus, {
    error: "Invalid shipment status",
});
const recordStatusSchema = zod_1.z.enum(client_1.ShipmentRecordStatus, {
    error: "recordStatus must be DRAFT, BOOKED, CONFIRMED or CANCELLED",
});
const manualReference = zod_1.z
    .string()
    .trim()
    .max(50, "Manual reference must be at most 50 characters")
    .regex(/^[A-Za-z0-9_\-/.]*$/, "Manual reference has invalid characters");
// One package row = one barcode label
const packageInput = zod_1.z.object({
    packageType: optionalText(60),
    quantity: zod_1.z
        .number({ error: "Package quantity must be a number" })
        .int("Package quantity must be a whole number")
        .min(1, "Package quantity must be at least 1")
        .max(100000)
        .optional(),
    weight: quantity("Package weight", 1000000),
    length: quantity("Length", 100000).optional(),
    width: quantity("Width", 100000).optional(),
    height: quantity("Height", 100000).optional(),
    contentsDescription: optionalText(255),
});
const pageQuery = {
    page: zod_1.z.string().regex(/^\d+$/, "page must be a number").optional(),
    limit: zod_1.z.string().regex(/^\d+$/, "limit must be a number").optional(),
};
// ===============================
// CREATE
// ===============================
exports.createShipmentSchema = zod_1.z.object({
    body: zod_1.z.object({
        senderId: idField("Sender"),
        receiverId: idField("Receiver"),
        originBranchId: zod_1.z.string().trim().min(1).optional(),
        destinationBranchId: zod_1.z.string().trim().min(1).optional(),
        originCountry: optionalText(80),
        originCity: optionalText(80),
        destinationCountry: optionalText(80),
        destinationCity: optionalText(80),
        pickupAddress: optionalText(255),
        deliveryAddress: optionalText(255),
        serviceTypeId: idField("Service type"),
        cargoMode: cargoModeSchema.optional(),
        bookingDate: dateString("Booking date").optional(),
        expectedDeliveryDate: dateString("Expected delivery date").optional(),
        cargoDescription: requiredText("Cargo description", 2, 500),
        // either send packages[] (count and weight are calculated) ...
        packages: zod_1.z.array(packageInput).max(100, "At most 100 packages").optional(),
        // ... or the totals directly
        packageCount: zod_1.z
            .number({ error: "Package count must be a number" })
            .int("Package count must be a whole number")
            .min(1, "Package count must be at least 1")
            .max(100000)
            .optional(),
        totalWeight: quantity("Total weight", 1000000).optional(),
        length: quantity("Length", 100000).optional(),
        width: quantity("Width", 100000).optional(),
        height: quantity("Height", 100000).optional(),
        declaredValue: quantity("Declared value", 999999999999.99).optional(),
        currency: currency.optional(),
        handlingInstructions: optionalText(500),
        internalNotes: optionalText(1000),
        manualReference: manualReference.optional(),
        // true = save as DRAFT (not booked, hidden from tracking)
        saveAsDraft: zod_1.z.boolean({ error: "saveAsDraft must be true or false" }).optional(),
        idempotencyKey: zod_1.z.string().trim().min(8).max(100).optional(),
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllShipmentsSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        status: shipmentStatusSchema.optional(),
        recordStatus: recordStatusSchema.optional(),
        senderId: zod_1.z.string().optional(),
        receiverId: zod_1.z.string().optional(),
        originBranchId: zod_1.z.string().optional(),
        destinationBranchId: zod_1.z.string().optional(),
        currentBranchId: zod_1.z.string().optional(),
        serviceTypeId: zod_1.z.string().optional(),
        cargoMode: cargoModeSchema.optional(),
        from: dateString("from").optional(),
        to: dateString("to").optional(),
        overdue: zod_1.z
            .enum(["true", "false"], { error: "overdue must be true or false" })
            .optional(),
        ...pageQuery,
        sortBy: zod_1.z.string().optional(),
        sortOrder: zod_1.z
            .enum(["asc", "desc"], { error: "sortOrder must be asc or desc" })
            .optional(),
    }),
});
// ===============================
// GET BY ID / DELETE / BOOK / CONFIRM (params)
// ===============================
exports.shipmentIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Shipment id is required"),
    }),
});
// ===============================
// LOOKUP by tracking number / manual reference / package barcode
// ===============================
exports.shipmentLookupSchema = zod_1.z.object({
    params: zod_1.z.object({
        code: zod_1.z.string().trim().min(3, "Enter a tracking number or barcode"),
    }),
});
// ===============================
// UPDATE
// ===============================
exports.updateShipmentSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Shipment id is required"),
    }),
    body: zod_1.z
        .object({
        senderId: idField("Sender").optional(),
        receiverId: idField("Receiver").optional(),
        // null clears the value
        originBranchId: zod_1.z.string().trim().min(1).nullable().optional(),
        destinationBranchId: zod_1.z.string().trim().min(1).nullable().optional(),
        originCountry: optionalText(80),
        originCity: requiredText("Origin city", 2, 80).optional(),
        destinationCountry: optionalText(80),
        destinationCity: requiredText("Destination city", 2, 80).optional(),
        pickupAddress: optionalText(255),
        deliveryAddress: requiredText("Delivery address", 3, 255).optional(),
        serviceTypeId: idField("Service type").optional(),
        cargoMode: cargoModeSchema.optional(),
        bookingDate: dateString("Booking date").optional(),
        expectedDeliveryDate: dateString("Expected delivery date")
            .nullable()
            .optional(),
        cargoDescription: requiredText("Cargo description", 2, 500).optional(),
        packageCount: zod_1.z
            .number({ error: "Package count must be a number" })
            .int("Package count must be a whole number")
            .min(1, "Package count must be at least 1")
            .max(100000)
            .optional(),
        totalWeight: quantity("Total weight", 1000000).optional(),
        length: quantity("Length", 100000).nullable().optional(),
        width: quantity("Width", 100000).nullable().optional(),
        height: quantity("Height", 100000).nullable().optional(),
        declaredValue: quantity("Declared value", 999999999999.99)
            .nullable()
            .optional(),
        currency: currency.optional(),
        handlingInstructions: optionalText(500),
        internalNotes: optionalText(1000),
        manualReference: manualReference.optional(),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
// ===============================
// STATUS UPDATE (creates a tracking event)
// ===============================
exports.updateShipmentStatusSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Shipment id is required"),
    }),
    body: zod_1.z.object({
        status: shipmentStatusSchema,
        branchId: zod_1.z.string().trim().min(1).optional(),
        location: optionalText(120),
        notes: optionalText(500),
        publicNote: optionalText(255),
        isPublic: zod_1.z.boolean({ error: "isPublic must be true or false" }).optional(),
        eventTime: dateString("Event time").optional(),
    }),
});
// ===============================
// CANCEL
// ===============================
exports.cancelShipmentSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Shipment id is required"),
    }),
    body: zod_1.z.object({
        reason: requiredText("Cancellation reason", 3, 255),
    }),
});
