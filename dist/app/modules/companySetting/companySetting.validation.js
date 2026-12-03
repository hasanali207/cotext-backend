"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateCompanySettingSchema = void 0;
const zod_1 = require("zod");
const optionalText = (max = 255) => zod_1.z.string().trim().max(max).optional();
const optionalUrl = (label) => zod_1.z
    .string()
    .trim()
    .url(`${label} must be a valid URL (https://...)`)
    .optional()
    .or(zod_1.z.literal(""));
const optionalEmail = zod_1.z
    .string()
    .trim()
    .email("Invalid email address")
    .optional()
    .or(zod_1.z.literal(""));
const prefix = (label) => zod_1.z
    .string({ error: `${label} must be a string` })
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(10, `${label} must be at most 10 characters`)
    .regex(/^[A-Za-z0-9]+$/, `${label} can contain only letters and numbers`);
const currency = zod_1.z
    .string({ error: "Currency must be a string" })
    .trim()
    .regex(/^[A-Za-z]{3}$/, "Currency must be a 3-letter code, e.g. USD");
const hexColor = zod_1.z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color must look like #1D4ED8")
    .optional()
    .or(zod_1.z.literal(""));
// ===============================
// UPDATE
// ===============================
exports.updateCompanySettingSchema = zod_1.z.object({
    body: zod_1.z
        .object({
        companyName: zod_1.z
            .string({ error: "Company name must be a string" })
            .trim()
            .min(2, "Company name must be at least 2 characters")
            .max(120, "Company name must be at most 120 characters")
            .optional(),
        logoUrl: optionalUrl("Logo URL"),
        email: optionalEmail,
        phone: optionalText(30),
        address: optionalText(255),
        website: optionalUrl("Website"),
        defaultCurrency: currency.optional(),
        trackingPrefix: prefix("Tracking prefix").optional(),
        invoicePrefix: prefix("Invoice prefix").optional(),
        paymentPrefix: prefix("Payment prefix").optional(),
        customerPrefix: prefix("Customer prefix").optional(),
        trackingTitle: optionalText(120),
        trackingSubtitle: optionalText(255),
        trackingPrimaryColor: hexColor,
        trackingFooterText: optionalText(255),
        // null clears the value (keep data forever)
        retentionDays: zod_1.z
            .number({ error: "Retention days must be a number" })
            .int("Retention days must be a whole number")
            .min(30, "Retention days must be at least 30")
            .max(3650, "Retention days must be at most 3650")
            .nullable()
            .optional(),
    })
        .refine((body) => Object.keys(body).length > 0, {
        error: "At least one field is required to update",
    }),
});
