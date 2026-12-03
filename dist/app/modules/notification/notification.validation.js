"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendNotificationSchema = exports.notificationIdParamSchema = exports.getAllNotificationsSchema = exports.channelSchema = exports.eventSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const dateString = (label) => zod_1.z
    .string({ error: `${label} must be a date` })
    .refine((value) => !Number.isNaN(Date.parse(value)), {
    error: `${label} must be a valid date`,
});
exports.eventSchema = zod_1.z.enum(client_1.NotificationEvent, {
    error: "event must be BOOKED, DISPATCHED, ARRIVED, OUT_FOR_DELIVERY, DELIVERED or EXCEPTION",
});
exports.channelSchema = zod_1.z.enum(client_1.NotificationChannel, {
    error: "channel must be EMAIL, SMS or WHATSAPP",
});
const statusSchema = zod_1.z.enum(client_1.NotificationStatus, {
    error: "status must be PENDING, SENT or FAILED",
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllNotificationsSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        shipmentId: zod_1.z.string().optional(),
        customerId: zod_1.z.string().optional(),
        event: exports.eventSchema.optional(),
        channel: exports.channelSchema.optional(),
        status: statusSchema.optional(),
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
// GET BY ID / RETRY (params)
// ===============================
exports.notificationIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Notification id is required"),
    }),
});
// ===============================
// SEND (manual notification for a shipment)
// ===============================
exports.sendNotificationSchema = zod_1.z.object({
    body: zod_1.z.object({
        shipmentId: stringField("Shipment").trim().min(1, "Shipment is required"),
        event: exports.eventSchema,
        // empty = every channel that has an active template for the event
        channels: zod_1.z.array(exports.channelSchema).min(1, "Select at least one channel").optional(),
        // empty = the people that normally get this event
        recipients: zod_1.z
            .array(zod_1.z.enum(["SENDER", "RECEIVER"], { error: "recipients can be SENDER or RECEIVER" }))
            .min(1, "Select at least one recipient")
            .optional(),
    }),
});
