"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebsiteServices = void 0;
const client_1 = require("@prisma/client");
const crypto_1 = __importDefault(require("crypto"));
const promises_1 = __importDefault(require("fs/promises"));
const http_status_1 = __importDefault(require("http-status"));
const path_1 = __importDefault(require("path"));
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const website_constant_1 = require("./website.constant");
// ---------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------
// "" from a form means "not set"
const clean = (value) => {
    if (typeof value === "string") {
        const trimmed = value.trim();
        return (trimmed === "" ? null : trimmed);
    }
    return value ?? null;
};
// copies only the keys that were sent (undefined = leave as it is)
const pickSent = (body, keys) => {
    const data = {};
    for (const key of keys) {
        if (body[key] !== undefined)
            data[key] = clean(body[key]);
    }
    return data;
};
const normalizeLocale = (value) => website_constant_1.AVAILABLE_LOCALES.includes(String(value || "").toUpperCase())
    ? String(value).toUpperCase()
    : website_constant_1.DEFAULT_LOCALE;
const cleanItems = (items) => {
    if (!Array.isArray(items))
        return null;
    return items
        .map((raw) => {
        const item = {};
        for (const key of [
            "icon",
            "title",
            "text",
            "value",
            "imageUrl",
            "url",
        ]) {
            const value = clean(raw?.[key]);
            if (typeof value === "string")
                item[key] = value;
        }
        if (item.icon &&
            !website_constant_1.WEBSITE_ICONS.includes(item.icon))
            delete item.icon;
        return item;
    })
        .filter((item) => Object.keys(item).length > 0);
};
// Tell the website to drop its cached copy (Next.js revalidateTag). Fire and forget.
const revalidateWebsite = () => {
    const url = process.env.FRONTEND_URL?.replace(/\/$/, "");
    const secret = process.env.REVALIDATE_SECRET;
    if (!url || !secret)
        return;
    fetch(`${url}/api/revalidate-website`, {
        method: "POST",
        headers: { "x-revalidate-secret": secret },
        signal: AbortSignal.timeout(5000),
    }).catch((error) => console.warn("[website] could not refresh the website cache:", error?.message));
};
const COMPANY_FIELDS = [
    "companyName",
    "logoUrl",
    "email",
    "phone",
    "address",
    "website",
];
const WEBSITE_FIELDS = [
    "logoDarkUrl",
    "faviconUrl",
    "primaryColor",
    "secondaryColor",
    "whatsapp",
    "businessHours",
    "mapEmbedUrl",
    "socialLinks",
    "metaTitle",
    "metaDescription",
    "metaKeywords",
    "ogImageUrl",
    "googleAnalyticsId",
];
// Public brand + contact + SEO (never invoice prefixes or other internal settings)
const loadSettings = async () => {
    const [company, website] = await Promise.all([
        prisma_1.default.companySetting.findUnique({
            where: { id: "default" },
            select: {
                companyName: true,
                logoUrl: true,
                email: true,
                phone: true,
                address: true,
                website: true,
            },
        }),
        prisma_1.default.websiteSetting.findUnique({ where: { id: "default" } }),
    ]);
    return {
        companyName: company?.companyName ?? "",
        logoUrl: company?.logoUrl ?? null,
        email: company?.email ?? null,
        phone: company?.phone ?? null,
        address: company?.address ?? null,
        website: company?.website ?? null,
        logoDarkUrl: website?.logoDarkUrl ?? null,
        faviconUrl: website?.faviconUrl ?? null,
        primaryColor: website?.primaryColor ?? "#2384c6",
        secondaryColor: website?.secondaryColor ?? null,
        whatsapp: website?.whatsapp ?? null,
        businessHours: website?.businessHours ?? null,
        mapEmbedUrl: website?.mapEmbedUrl ?? null,
        socialLinks: website?.socialLinks ?? {},
        metaTitle: website?.metaTitle ?? null,
        metaDescription: website?.metaDescription ?? null,
        metaKeywords: website?.metaKeywords ?? null,
        ogImageUrl: website?.ogImageUrl ?? null,
        googleAnalyticsId: website?.googleAnalyticsId ?? null,
    };
};
// ===============================
// PUBLIC: everything the website needs, in one call
// A section uses its own language row, else the main-language (French) row, else the
// built-in default of the asked language. Pictures and links fall back to the French row
// when a translation leaves them empty.
// ===============================
const getPublic = async (localeRaw) => {
    const locale = normalizeLocale(localeRaw);
    const locales = locale === website_constant_1.DEFAULT_LOCALE ? [website_constant_1.DEFAULT_LOCALE] : [locale, website_constant_1.DEFAULT_LOCALE];
    const [settings, rows] = await Promise.all([
        loadSettings(),
        prisma_1.default.websiteSection.findMany({
            where: { locale: { in: locales } },
        }),
    ]);
    const rowOf = (key, lang) => rows.find((row) => row.key === key && row.locale === lang);
    const sections = {};
    for (const definition of website_constant_1.SECTION_DEFINITIONS) {
        const own = rowOf(definition.key, locale);
        const main = rowOf(definition.key, website_constant_1.DEFAULT_LOCALE);
        const source = own ?? main;
        if (!source) {
            const defaults = (0, website_constant_1.defaultsOf)(definition, locale);
            sections[definition.key] = {
                ...defaults,
                isVisible: defaults.isVisible ?? true,
            };
            continue;
        }
        sections[definition.key] = {
            title: source.title,
            subtitle: source.subtitle,
            body: source.body,
            imageUrl: source.imageUrl ?? main?.imageUrl ?? null,
            buttonText: source.buttonText,
            buttonUrl: source.buttonUrl ?? main?.buttonUrl ?? null,
            items: source.items ?? null,
            isVisible: source.isVisible,
        };
    }
    return { locale, availableLocales: website_constant_1.AVAILABLE_LOCALES, settings, sections };
};
// ===============================
// ADMIN: settings + every section definition + every saved row
// ===============================
const getAdmin = async () => {
    const [settings, rows] = await Promise.all([
        loadSettings(),
        prisma_1.default.websiteSection.findMany({
            orderBy: [{ key: "asc" }, { locale: "asc" }],
        }),
    ]);
    return {
        settings,
        definitions: website_constant_1.SECTION_DEFINITIONS,
        sections: rows,
        icons: website_constant_1.WEBSITE_ICONS,
        locales: website_constant_1.AVAILABLE_LOCALES,
    };
};
// ===============================
// ADMIN: brand, contact, SEO
// ===============================
const updateSettings = async (body, actor) => {
    const companyData = pickSent(body, COMPANY_FIELDS);
    const websiteData = pickSent(body, WEBSITE_FIELDS);
    if ("companyName" in companyData && !companyData.companyName) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Company name is required");
    }
    if ("socialLinks" in websiteData) {
        const links = (websiteData.socialLinks ?? {});
        const kept = {};
        for (const [name, url] of Object.entries(links)) {
            const value = clean(url);
            if (typeof value === "string")
                kept[name] = value;
        }
        websiteData.socialLinks = Object.keys(kept).length ? kept : client_1.Prisma.DbNull;
    }
    const before = await loadSettings();
    await prisma_1.default.$transaction(async (tx) => {
        if (Object.keys(companyData).length) {
            await tx.companySetting.upsert({
                where: { id: "default" },
                update: companyData,
                create: {
                    id: "default",
                    ...companyData,
                    companyName: companyData.companyName || "My Company",
                },
            });
        }
        if (Object.keys(websiteData).length) {
            await tx.websiteSetting.upsert({
                where: { id: "default" },
                update: websiteData,
                create: {
                    id: "default",
                    ...websiteData,
                },
            });
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE",
                entity: "WebsiteSetting",
                entityId: "default",
                oldData: before,
                newData: {
                    ...companyData,
                    ...websiteData,
                },
            },
        });
    });
    revalidateWebsite();
    return loadSettings();
};
// ===============================
// ADMIN: one section, one language
// ===============================
const upsertSection = async (key, localeRaw, body, actor) => {
    const definition = (0, website_constant_1.definitionOf)(key);
    if (!definition)
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, website_constant_1.WebsiteMessages.UNKNOWN_SECTION);
    const locale = normalizeLocale(localeRaw);
    // only the fields this section uses are saved
    const data = {
        key,
        locale,
        updatedBy: actor.id,
    };
    for (const field of definition.fields) {
        if (field === "items")
            continue;
        if (body[field] !== undefined)
            data[field] = clean(body[field]);
    }
    if (definition.fields.includes("items") && body.items !== undefined) {
        const allowed = new Set(definition.itemFields ?? []);
        const items = (cleanItems(body.items) ?? [])
            .map((item) => Object.fromEntries(Object.entries(item).filter(([name]) => allowed.has(name))))
            .filter((item) => Object.keys(item).length > 0);
        if (definition.maxItems && items.length > definition.maxItems) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, `${definition.label} can have at most ${definition.maxItems} ${(definition.itemLabel || "item").toLowerCase()}s`);
        }
        data.items = items.length
            ? items
            : client_1.Prisma.DbNull;
    }
    if (typeof body.isVisible === "boolean")
        data.isVisible = body.isVisible;
    const { key: _key, locale: _locale, ...update } = data;
    const section = await prisma_1.default.websiteSection.upsert({
        where: { key_locale: { key, locale } },
        update,
        create: data,
    });
    await prisma_1.default.auditLog.create({
        data: {
            userId: actor.id,
            action: "UPDATE",
            entity: "WebsiteSection",
            entityId: `${key}:${locale}`,
            newData: update,
        },
    });
    revalidateWebsite();
    return section;
};
// Back to the built-in default (or to English, for a translation)
const resetSection = async (key, localeRaw, actor) => {
    if (!(0, website_constant_1.definitionOf)(key))
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, website_constant_1.WebsiteMessages.UNKNOWN_SECTION);
    const locale = normalizeLocale(localeRaw);
    await prisma_1.default.websiteSection.deleteMany({ where: { key, locale } });
    await prisma_1.default.auditLog.create({
        data: {
            userId: actor.id,
            action: "RESET",
            entity: "WebsiteSection",
            entityId: `${key}:${locale}`,
        },
    });
    revalidateWebsite();
    return null;
};
// ===============================
// ADMIN: pictures
// Saved in this company's own folder (uploads/website), served at /uploads/website/...
// The type is read from the file's first bytes, not from its name. SVG is not accepted:
// an SVG can carry script that would run on the API's domain.
// ===============================
const IMAGE_TYPES = [
    {
        ext: "png",
        mime: "image/png",
        match: (b) => b
            .subarray(0, 8)
            .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    },
    {
        ext: "jpg",
        mime: "image/jpeg",
        match: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    },
    {
        ext: "webp",
        mime: "image/webp",
        match: (b) => b.toString("ascii", 0, 4) === "RIFF" &&
            b.toString("ascii", 8, 12) === "WEBP",
    },
    {
        ext: "gif",
        mime: "image/gif",
        match: (b) => b.toString("ascii", 0, 4) === "GIF8",
    },
    {
        ext: "ico",
        mime: "image/x-icon",
        match: (b) => b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0,
    },
];
const uploadMedia = async (file, alt, baseUrl, actor) => {
    if (!file)
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Choose an image to upload");
    if (file.size > website_constant_1.MEDIA_MAX_BYTES)
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Image must be 5 MB or smaller");
    const type = IMAGE_TYPES.find((candidate) => candidate.match(file.buffer));
    if (!type)
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Use a PNG, JPG, WEBP, GIF or ICO image");
    const name = `${Date.now()}-${crypto_1.default.randomBytes(6).toString("hex")}.${type.ext}`;
    const dir = path_1.default.join(process.cwd(), website_constant_1.MEDIA_DIR);
    await promises_1.default.mkdir(dir, { recursive: true });
    await promises_1.default.writeFile(path_1.default.join(dir, name), file.buffer);
    const publicBase = (process.env.API_PUBLIC_URL || baseUrl).replace(/\/$/, "");
    return prisma_1.default.websiteMedia.create({
        data: {
            url: `${publicBase}/${website_constant_1.MEDIA_DIR}/${name}`,
            fileName: name,
            mimeType: type.mime,
            size: file.size,
            alt: clean(alt),
            uploadedBy: actor.id,
        },
    });
};
const listMedia = async () => prisma_1.default.websiteMedia.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
const deleteMedia = async (id, actor) => {
    const media = await prisma_1.default.websiteMedia.findUnique({ where: { id } });
    if (!media)
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, "Image not found");
    await prisma_1.default.websiteMedia.delete({ where: { id } });
    // basename: a stored name can never point outside the uploads folder
    await promises_1.default
        .unlink(path_1.default.join(process.cwd(), website_constant_1.MEDIA_DIR, path_1.default.basename(media.fileName)))
        .catch(() => undefined);
    await prisma_1.default.auditLog.create({
        data: {
            userId: actor.id,
            action: "DELETE",
            entity: "WebsiteMedia",
            entityId: id,
            oldData: { url: media.url },
        },
    });
    return null;
};
exports.WebsiteServices = {
    getPublic,
    getAdmin,
    updateSettings,
    upsertSection,
    resetSection,
    uploadMedia,
    listMedia,
    deleteMedia,
};
