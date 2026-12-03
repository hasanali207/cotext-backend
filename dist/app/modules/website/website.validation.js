"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mediaIdSchema = exports.resetSectionSchema = exports.upsertSectionSchema = exports.updateSettingsSchema = exports.publicWebsiteSchema = void 0;
const zod_1 = require("zod");
const website_constant_1 = require("./website.constant");
const LOCALES = ["FR", "EN"]; // keep in step with `enum Locale` in the schema
// empty string from a form = clear the field
const optionalText = (max) => zod_1.z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => (value ? value : null));
// https://... or a path on the site ("/tracking"); no javascript: links
const link = zod_1.z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === "" ||
    value.startsWith("/") ||
    /^https?:\/\//i.test(value) ||
    /^(mailto|tel):/i.test(value), {
    message: "Use a full https:// link or a page path like /tracking",
})
    .optional()
    .nullable()
    .transform((value) => (value ? value : null));
const color = zod_1.z
    .string()
    .trim()
    .regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, "Use a color like #2563eb")
    .optional()
    .nullable()
    .or(zod_1.z.literal("").transform(() => null));
const item = zod_1.z.object({
    icon: zod_1.z
        .enum(website_constant_1.WEBSITE_ICONS)
        .optional()
        .or(zod_1.z.literal("").transform(() => undefined)),
    title: zod_1.z.string().trim().max(150).optional(),
    text: zod_1.z.string().trim().max(600).optional(),
    value: zod_1.z.string().trim().max(40).optional(),
    imageUrl: link,
    url: link,
});
exports.publicWebsiteSchema = zod_1.z.object({
    query: zod_1.z.object({ locale: zod_1.z.enum(LOCALES).optional() }),
});
exports.updateSettingsSchema = zod_1.z.object({
    body: zod_1.z.object({
        // stored in CompanySetting (shared with emails / invoices)
        companyName: zod_1.z
            .string()
            .trim()
            .min(1, "Company name is required")
            .max(120)
            .optional(),
        logoUrl: link,
        email: zod_1.z
            .string()
            .trim()
            .email("Enter a valid email")
            .max(150)
            .optional()
            .nullable()
            .or(zod_1.z.literal("").transform(() => null)),
        phone: optionalText(40),
        address: optionalText(300),
        website: link,
        // stored in WebsiteSetting
        logoDarkUrl: link,
        faviconUrl: link,
        primaryColor: color,
        secondaryColor: color,
        whatsapp: optionalText(40),
        businessHours: optionalText(200),
        mapEmbedUrl: zod_1.z
            .string()
            .trim()
            .max(2000)
            .refine((value) => value === "" || value.startsWith("https://www.google.com/maps/embed"), {
            message: "Paste the link from Google Maps → Share → Embed a map",
        })
            .optional()
            .nullable()
            .transform((value) => (value ? value : null)),
        socialLinks: zod_1.z
            .object({
            facebook: link,
            instagram: link,
            linkedin: link,
            x: link,
            youtube: link,
            tiktok: link,
        })
            .partial()
            .optional()
            .nullable(),
        metaTitle: optionalText(70),
        metaDescription: optionalText(160),
        metaKeywords: optionalText(300),
        ogImageUrl: link,
        googleAnalyticsId: zod_1.z
            .string()
            .trim()
            .regex(/^G-[A-Z0-9]{4,20}$/, "Looks like G-XXXXXXXXXX")
            .optional()
            .nullable()
            .or(zod_1.z.literal("").transform(() => null)),
    }),
});
exports.upsertSectionSchema = zod_1.z.object({
    params: zod_1.z.object({ key: zod_1.z.string().min(1).max(60) }),
    query: zod_1.z.object({ locale: zod_1.z.enum(LOCALES).optional() }),
    body: zod_1.z.object({
        title: optionalText(200),
        subtitle: optionalText(400),
        body: optionalText(5000),
        imageUrl: link,
        buttonText: optionalText(60),
        buttonUrl: link,
        items: zod_1.z.array(item).max(20).optional().nullable(),
        isVisible: zod_1.z.boolean().optional(),
    }),
});
exports.resetSectionSchema = zod_1.z.object({
    params: zod_1.z.object({ key: zod_1.z.string().min(1).max(60) }),
    query: zod_1.z.object({ locale: zod_1.z.enum(LOCALES).optional() }),
});
exports.mediaIdSchema = zod_1.z.object({
    params: zod_1.z.object({ id: zod_1.z.string().min(1) }),
});
