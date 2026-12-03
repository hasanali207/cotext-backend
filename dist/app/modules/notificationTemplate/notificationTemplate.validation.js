"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.testTemplateSchema = exports.previewTemplateSchema = exports.updateTemplateSchema = exports.templateIdParamSchema = exports.getAllTemplatesSchema = exports.createTemplateSchema = void 0;
const zod_1 = require("zod");
const notification_validation_1 = require("../notification/notification.validation");
// zod v4: use `error` (function or string) instead of required_error / errorMap
const stringField = (label) => zod_1.z.string({
    error: (issue) => issue.input === undefined
        ? `${label} is required`
        : `${label} must be a string`,
});
const body = stringField("Message body")
    .trim()
    .min(5, "Message body must be at least 5 characters")
    .max(5000, "Message body is too long");
const subject = zod_1.z.string().trim().max(150, "Subject must be at most 150 characters");
// ===============================
// CREATE
// ===============================
exports.createTemplateSchema = zod_1.z.object({
    body: zod_1.z.object({
        event: notification_validation_1.eventSchema,
        channel: notification_validation_1.channelSchema,
        // required for EMAIL, ignored for SMS / WHATSAPP
        subject: subject.optional(),
        body,
        isActive: zod_1.z.boolean({ error: "isActive must be true or false" }).optional(),
    }),
});
// ===============================
// GET ALL (query)
// ===============================
exports.getAllTemplatesSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().optional(),
        event: notification_validation_1.eventSchema.optional(),
        channel: notification_validation_1.channelSchema.optional(),
        isActive: zod_1.z
            .enum(["true", "false"], { error: "isActive must be true or false" })
            .optional(),
    }),
});
// ===============================
// GET BY ID / DELETE (params)
// ===============================
exports.templateIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Template id is required"),
    }),
});
// ===============================
// UPDATE
// ===============================
exports.updateTemplateSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Template id is required"),
    }),
    body: zod_1.z
        .object({
        subject: subject.optional(),
        body: body.optional(),
        isActive: zod_1.z.boolean({ error: "isActive must be true or false" }).optional(),
    })
        .refine((value) => Object.keys(value).length > 0, {
        error: "At least one field is required to update",
    }),
});
// ===============================
// PREVIEW (with a real shipment, or with sample data)
// ===============================
exports.previewTemplateSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Template id is required"),
    }),
    body: zod_1.z.object({
        shipmentId: zod_1.z.string().trim().min(1).optional(),
    }),
});
// ===============================
// TEST (sends a real message to one address / number)
// ===============================
exports.testTemplateSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().min(1, "Template id is required"),
    }),
    body: zod_1.z.object({
        recipient: stringField("Recipient").trim().min(5, "Enter an email address or phone number").max(120),
    }),
});
