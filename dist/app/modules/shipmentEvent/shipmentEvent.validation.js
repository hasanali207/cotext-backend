"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bulkScanSchema = exports.scanShipmentSchema = exports.updateShipmentEventSchema = exports.shipmentEventIdParamSchema = exports.getAllShipmentEventsSchema = exports.createShipmentEventSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
const shipmentEvent_constant_1 = require("./shipmentEvent.constant");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const optionalText = (max = 255) => zod_1.z.string().trim().max(max).optional();
const dateString = (label) => zod_1.z
    .string({ error: `${label} must be a date` })
    .refine((value) => !Number.isNaN(Date.parse(value)), {
    error: `${label} must be a valid date`,
});
const shipmentStatusSchema = zod_1.z.enum(client_1.ShipmentStatus, {
    error: "Invalid shipment status",
});
const code = stringField("Code").trim().min(3, "Enter a tracking number or barcode").max(80);
// Same fields as a status update, used by the scan endpoints
const scanFields = {
    status: shipmentStatusSchema,
    branchId: zod_1.z.string().trim().min(1).optional(),
    location: optionalText(120),
    notes: optionalText(500),
    publicNote: optionalText(255),
    isPublic: zod_1.z.boolean({ error: "isPublic must be true or false" }).optional(),
    eventTime: dateString("Event time").optional(),
};
// ===============================
// CREATE (note-only event, the shipment status does not change)
// ===============================
exports.createShipmentEventSchema = zod_1.z.object({
    body: zod_1.z.object({
        shipmentId: stringField("Shipment").trim().min(1, "Shipment is required"),
        branchId: zod_1.z.string().trim().min(1).optional(),
        location: optionalText(120),
        notes: optionalText(500),
        publicNote: optionalText(255),
        isPublic: zod_1.z.boolean({ error: "isPublic must be true or false" }).optional(),
        eventTime: dateString("Event time").optional(),
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllShipmentEventsSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        shipmentId: zod_1.z.string().optional(),
        status: shipmentStatusSchema.optional(),
        branchId: zod_1.z.string().optional(),
        isPublic: zod_1.z
            .enum(["true", "false"], { error: "isPublic must be true or false" })
            .optional(),
        from: dateString("from").optional(),
        to: dateString("to").optional(),
        page: zod_1.z.string().regex(/^\d+$/, "page must be a number").optional(),
        limit: zod_1.z.string().regex(/^\d+$/, "limit must be a number").optional(),
        sortBy: zod_1.z.string().optional(),
        sortOrder: zod_1.z
            .enum(["asc", "desc"], { error: "sortOrder must be asc or desc" })
            .optional(),
    }),
});
// ===============================
// GET BY ID (params)
// ===============================
exports.shipmentEventIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Event id is required"),
    }),
});
// ===============================
// UPDATE (wording and visibility only)
// ===============================
exports.updateShipmentEventSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Event id is required"),
    }),
    body: zod_1.z
        .object({
        notes: optionalText(500),
        publicNote: optionalText(255),
        location: optionalText(120),
        isPublic: zod_1.z.boolean({ error: "isPublic must be true or false" }).optional(),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
// ===============================
// SCAN (one code) and BULK SCAN (many codes, same status)
// ===============================
exports.scanShipmentSchema = zod_1.z.object({
    body: zod_1.z.object({
        code,
        ...scanFields,
    }),
});
exports.bulkScanSchema = zod_1.z.object({
    body: zod_1.z.object({
        codes: zod_1.z
            .array(code)
            .min(1, "Add at least one code")
            .max(shipmentEvent_constant_1.MAX_BULK_CODES, `At most ${shipmentEvent_constant_1.MAX_BULK_CODES} codes at once`),
        ...scanFields,
    }),
});
