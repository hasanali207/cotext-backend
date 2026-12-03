"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.convertQuoteRequestSchema = exports.updateQuoteRequestSchema = exports.quoteRequestIdSchema = exports.listQuoteRequestsSchema = exports.createQuoteRequestSchema = void 0;
const zod_1 = require("zod");
const quoteRequest_constant_1 = require("./quoteRequest.constant");
const optionalText = (max) => zod_1.z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => (value ? value : null));
// numbers may arrive as text from a form: "500", "1 200,5"
const optionalNumber = (max) => zod_1.z
    .union([zod_1.z.number(), zod_1.z.string()])
    .optional()
    .nullable()
    .transform((value, ctx) => {
    if (value === undefined || value === null || value === "")
        return null;
    const parsed = typeof value === "number"
        ? value
        : Number(String(value).replace(/\s/g, "").replace(",", "."));
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > max) {
        ctx.addIssue({
            code: zod_1.z.ZodIssueCode.custom,
            message: "Enter a valid number",
        });
        return zod_1.z.NEVER;
    }
    return parsed;
});
// International numbers: + and 8 to 15 digits (spaces, dots, dashes, brackets allowed)
const phone = zod_1.z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .max(30)
    .refine((value) => /^\+?\d{8,15}$/.test(value.replace(/[\s().-]/g, "")), {
    message: "Enter a valid phone number",
});
exports.createQuoteRequestSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().trim().min(2, "Name is required").max(120),
        companyName: optionalText(150),
        email: zod_1.z
            .string()
            .trim()
            .toLowerCase()
            .email("Enter a valid email address")
            .max(150)
            .optional()
            .nullable()
            .or(zod_1.z.literal("").transform(() => null)),
        phone,
        service: zod_1.z.enum(quoteRequest_constant_1.QUOTE_SERVICES, { message: "Choose a service" }),
        origin: optionalText(150),
        destination: optionalText(150),
        weightKg: optionalNumber(10_000_000),
        volumeM3: optionalNumber(100_000),
        packageCount: optionalNumber(1_000_000),
        goodsDescription: optionalText(300),
        details: optionalText(3000),
        preferredDate: zod_1.z
            .string()
            .trim()
            .optional()
            .nullable()
            .refine((value) => !value || !Number.isNaN(Date.parse(value)), "Enter a valid date"),
        locale: zod_1.z
            .string()
            .trim()
            .toUpperCase()
            .optional()
            .transform((value) => (value === "EN" ? "EN" : "FR")),
        source: optionalText(200),
        // honeypot: real visitors never fill this hidden field
        website: zod_1.z.string().optional(),
        turnstileToken: zod_1.z.string().optional(),
        // "quote" form (old name) = service; still accepted from older pages
        type: zod_1.z.string().optional(),
        qty: zod_1.z.union([zod_1.z.number(), zod_1.z.string()]).optional(),
    }),
});
exports.listQuoteRequestsSchema = zod_1.z.object({
    query: zod_1.z.object({
        searchTerm: zod_1.z.string().trim().max(100).optional(),
        status: zod_1.z.enum(quoteRequest_constant_1.QUOTE_STATUSES).optional(),
        service: zod_1.z.enum(quoteRequest_constant_1.QUOTE_SERVICES).optional(),
        assignedToId: zod_1.z.string().trim().max(60).optional(),
        mine: zod_1.z.enum(["true", "false"]).optional(),
        open: zod_1.z.enum(["true", "false"]).optional(),
        fromDate: zod_1.z.string().trim().optional(),
        toDate: zod_1.z.string().trim().optional(),
        page: zod_1.z.string().regex(/^\d+$/).optional(),
        limit: zod_1.z.string().regex(/^\d+$/).optional(),
        sortBy: zod_1.z.string().optional(),
        sortOrder: zod_1.z.enum(["asc", "desc"]).optional(),
    }),
});
exports.quoteRequestIdSchema = zod_1.z.object({
    params: zod_1.z.object({ id: zod_1.z.string().min(1) }),
});
exports.updateQuoteRequestSchema = zod_1.z.object({
    params: zod_1.z.object({ id: zod_1.z.string().min(1) }),
    body: zod_1.z
        .object({
        status: zod_1.z.enum(quoteRequest_constant_1.QUOTE_STATUSES).optional(),
        assignedToId: zod_1.z
            .string()
            .trim()
            .max(60)
            .optional()
            .nullable()
            .or(zod_1.z.literal("").transform(() => null)),
        quotedAmount: optionalNumber(1_000_000_000_000),
        currency: zod_1.z
            .string()
            .trim()
            .toUpperCase()
            .regex(/^[A-Z]{3}$/, "Use a 3-letter currency, e.g. XAF")
            .optional()
            .nullable()
            .or(zod_1.z.literal("").transform(() => null)),
        internalNotes: optionalText(5000),
        lostReason: optionalText(500),
        // staff may correct what the visitor typed
        name: zod_1.z.string().trim().min(2).max(120).optional(),
        companyName: optionalText(150),
        email: zod_1.z
            .string()
            .trim()
            .toLowerCase()
            .email("Enter a valid email address")
            .max(150)
            .optional()
            .nullable()
            .or(zod_1.z.literal("").transform(() => null)),
        phone: phone.optional(),
        service: zod_1.z.enum(quoteRequest_constant_1.QUOTE_SERVICES).optional(),
        origin: optionalText(150),
        destination: optionalText(150),
        weightKg: optionalNumber(10_000_000),
        volumeM3: optionalNumber(100_000),
        packageCount: optionalNumber(1_000_000),
        goodsDescription: optionalText(300),
        details: optionalText(3000),
    })
        .refine((body) => Object.keys(body).length > 0, "Nothing to update"),
});
exports.convertQuoteRequestSchema = zod_1.z.object({
    params: zod_1.z.object({ id: zod_1.z.string().min(1) }),
    body: zod_1.z
        .object({
        // link to this existing customer instead of creating a new one
        customerId: zod_1.z.string().min(1).optional(),
    })
        .optional(),
});
