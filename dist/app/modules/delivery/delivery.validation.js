"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelDeliverySchema = exports.deliveryAttemptSchema = exports.updateDeliverySchema = exports.getDriversSchema = exports.deliveryIdParamSchema = exports.getAllDeliveriesSchema = exports.createDeliverySchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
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
const optionalUrl = (label) => zod_1.z
    .string()
    .trim()
    .url(`${label} must be a valid URL (https://...)`)
    .max(500, `${label} is too long`)
    .optional()
    .or(zod_1.z.literal(""));
const deliveryStatusSchema = zod_1.z.enum(client_1.DeliveryStatus, {
    error: "status must be ASSIGNED, OUT_FOR_DELIVERY, DELIVERED, FAILED or CANCELLED",
});
const pageQuery = {
    page: zod_1.z.string().regex(/^\d+$/, "page must be a number").optional(),
    limit: zod_1.z.string().regex(/^\d+$/, "limit must be a number").optional(),
};
// ===============================
// CREATE (assign a delivery)
// ===============================
exports.createDeliverySchema = zod_1.z.object({
    body: zod_1.z
        .object({
        shipmentId: stringField("Shipment").trim().min(1, "Shipment is required"),
        assignedToId: zod_1.z.string().trim().min(1).optional(),
        partnerName: optionalText(120),
        vehicle: optionalText(60),
        plannedDate: dateString("Planned date").optional(),
        notes: optionalText(500),
    })
        .refine((body) => Boolean(body.assignedToId?.trim() || body.partnerName?.trim()), {
        error: "Assign a delivery staff member or enter a delivery partner",
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllDeliveriesSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        shipmentId: zod_1.z.string().optional(),
        status: deliveryStatusSchema.optional(),
        assignedToId: zod_1.z.string().optional(),
        from: dateString("from").optional(),
        to: dateString("to").optional(),
        ...pageQuery,
        sortBy: zod_1.z.string().optional(),
        sortOrder: zod_1.z
            .enum(["asc", "desc"], { error: "sortOrder must be asc or desc" })
            .optional(),
    }),
});
// ===============================
// GET BY ID / START / DELETE (params)
// ===============================
exports.deliveryIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Delivery id is required"),
    }),
});
// ===============================
// DRIVERS (delivery staff dropdown)
// ===============================
exports.getDriversSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
    }),
});
// ===============================
// UPDATE
// ===============================
exports.updateDeliverySchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Delivery id is required"),
    }),
    body: zod_1.z
        .object({
        // null clears the value
        assignedToId: zod_1.z.string().trim().min(1).nullable().optional(),
        partnerName: optionalText(120),
        vehicle: optionalText(60),
        plannedDate: dateString("Planned date").nullable().optional(),
        notes: optionalText(500),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
// ===============================
// ATTEMPT (success with proof of delivery, or failure with a reason)
// Proof is optional: signature / photo are links, GPS needs the device's permission.
// ===============================
exports.deliveryAttemptSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Delivery id is required"),
    }),
    body: zod_1.z
        .object({
        status: zod_1.z.enum(client_1.AttemptStatus, { error: "status must be SUCCESS or FAILED" }),
        failureReason: optionalText(255),
        recipientName: optionalText(120),
        signatureUrl: optionalUrl("Signature URL"),
        photoUrl: optionalUrl("Photo URL"),
        latitude: zod_1.z
            .number({ error: "Latitude must be a number" })
            .min(-90, "Latitude must be between -90 and 90")
            .max(90, "Latitude must be between -90 and 90")
            .optional(),
        longitude: zod_1.z
            .number({ error: "Longitude must be a number" })
            .min(-180, "Longitude must be between -180 and 180")
            .max(180, "Longitude must be between -180 and 180")
            .optional(),
        notes: optionalText(500),
        attemptedAt: dateString("Attempt time").optional(),
    })
        .refine((body) => body.status !== client_1.AttemptStatus.SUCCESS || Boolean(body.recipientName?.trim()), {
        error: "Recipient name is required for a successful delivery",
    })
        .refine((body) => body.status !== client_1.AttemptStatus.FAILED || (body.failureReason?.trim().length ?? 0) >= 3, {
        error: "A failed delivery needs a reason (at least 3 characters)",
    })
        .refine((body) => (body.latitude === undefined) === (body.longitude === undefined), {
        error: "Send both latitude and longitude, or neither",
    }),
});
// ===============================
// CANCEL
// ===============================
exports.cancelDeliverySchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Delivery id is required"),
    }),
    body: zod_1.z.object({
        reason: stringField("Reason")
            .trim()
            .min(3, "Reason must be at least 3 characters")
            .max(255, "Reason must be at most 255 characters"),
    }),
});
