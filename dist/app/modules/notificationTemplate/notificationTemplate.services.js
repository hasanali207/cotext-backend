"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationTemplateServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const notification_render_1 = require("../notification/notification.render");
const notification_services_1 = require("../notification/notification.services");
const notificationTemplate_constant_1 = require("./notificationTemplate.constant");
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
// First use: create the standard templates (inactive). Never again, so a deleted
// template stays deleted.
const ensureDefaults = async () => {
    const count = await prisma_1.default.notificationTemplate.count();
    if (count > 0)
        return;
    const channels = [client_1.NotificationChannel.EMAIL, client_1.NotificationChannel.SMS];
    await prisma_1.default.notificationTemplate.createMany({
        data: notificationTemplate_constant_1.DEFAULT_TEMPLATES.flatMap((item) => channels.map((channel) => ({
            event: item.event,
            channel,
            subject: channel === client_1.NotificationChannel.EMAIL ? item.subject : null,
            body: item.body,
            isActive: false,
        }))),
        skipDuplicates: true,
    });
};
// Checks that apply to create and update (on the final, merged values)
const assertTemplateContent = (channel, subject, body) => {
    if (channel === client_1.NotificationChannel.EMAIL && !subject) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, notificationTemplate_constant_1.TemplateMessages.SUBJECT_REQUIRED);
    }
    if (body.length > notificationTemplate_constant_1.MAX_BODY_LENGTH[channel]) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, `${notificationTemplate_constant_1.TemplateMessages.BODY_TOO_LONG} (${channel}: at most ${notificationTemplate_constant_1.MAX_BODY_LENGTH[channel]} characters)`);
    }
    const invalid = (0, notification_render_1.findInvalidPlaceholders)(`${subject ?? ""} ${body}`);
    if (invalid.length > 0) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, `${notificationTemplate_constant_1.TemplateMessages.BAD_PLACEHOLDERS}: ${invalid.map((item) => `{{${item}}}`).join(", ")}. Allowed: ${notification_render_1.ALLOWED_PLACEHOLDERS.map((item) => `{{${item}}}`).join(", ")}`);
    }
};
// ===============================
// CREATE
// ===============================
const createTemplate = async (payload, actor) => {
    const subject = payload.channel === client_1.NotificationChannel.EMAIL ? toNullable(payload.subject) : null;
    const body = payload.body.trim();
    assertTemplateContent(payload.channel, subject, body);
    return prisma_1.default.$transaction(async (tx) => {
        const exists = await tx.notificationTemplate.findUnique({
            where: { event_channel: { event: payload.event, channel: payload.channel } },
            select: { id: true },
        });
        if (exists) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, notificationTemplate_constant_1.TemplateMessages.EXISTS);
        }
        const template = await tx.notificationTemplate.create({
            data: {
                event: payload.event,
                channel: payload.channel,
                subject,
                body,
                isActive: payload.isActive ?? false,
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CREATE",
                entity: "NotificationTemplate",
                entityId: template.id,
                newData: { event: template.event, channel: template.channel, isActive: template.isActive },
            },
        });
        return template;
    });
};
// ===============================
// GET ALL (small list, no pagination)
// ===============================
const getAllTemplates = async (params) => {
    await ensureDefaults();
    const { searchTerm, event, channel, isActive } = params;
    const where = {
        ...(searchTerm && {
            OR: notificationTemplate_constant_1.TEMPLATE_SEARCHABLE_FIELDS.map((field) => ({
                [field]: { contains: searchTerm, mode: "insensitive" },
            })),
        }),
        ...(event && { event }),
        ...(channel && { channel }),
        ...(isActive !== undefined && { isActive: String(isActive) === "true" }),
    };
    return prisma_1.default.notificationTemplate.findMany({
        where,
        orderBy: [{ event: "asc" }, { channel: "asc" }],
    });
};
// ===============================
// PLACEHOLDERS (for the editor)
// ===============================
const getPlaceholders = async () => notification_render_1.ALLOWED_PLACEHOLDERS.map((name) => ({
    name,
    token: `{{${name}}}`,
    example: notification_render_1.SAMPLE_VARIABLES[name],
}));
// ===============================
// GET BY ID
// ===============================
const getTemplateById = async (id) => {
    const template = await prisma_1.default.notificationTemplate.findUnique({ where: { id } });
    if (!template) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, notificationTemplate_constant_1.TemplateMessages.NOT_FOUND);
    }
    return template;
};
// ===============================
// UPDATE
// ===============================
const updateTemplate = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await tx.notificationTemplate.findUnique({ where: { id } });
        if (!old) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, notificationTemplate_constant_1.TemplateMessages.NOT_FOUND);
        }
        const data = {};
        for (const key of notificationTemplate_constant_1.TEMPLATE_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            data[key] =
                typeof value === "string"
                    ? notificationTemplate_constant_1.TEMPLATE_NULLABLE_FIELDS.includes(key)
                        ? toNullable(value)
                        : value.trim()
                    : value;
        }
        // SMS / WhatsApp have no subject
        if (old.channel !== client_1.NotificationChannel.EMAIL)
            delete data.subject;
        // check the final text, not only the fields that were sent
        assertTemplateContent(old.channel, ("subject" in data ? data.subject : old.subject) ?? null, ("body" in data ? data.body : old.body));
        const updated = await tx.notificationTemplate.update({
            where: { id },
            data: data,
        });
        // Audit only the fields that were sent
        const oldData = {};
        for (const key of Object.keys(data)) {
            oldData[key] = old[key];
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE",
                entity: "NotificationTemplate",
                entityId: id,
                oldData: oldData,
                newData: data,
            },
        });
        return updated;
    });
};
// ===============================
// DELETE
// ===============================
const deleteTemplate = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const template = await tx.notificationTemplate.findUnique({ where: { id } });
        if (!template) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, notificationTemplate_constant_1.TemplateMessages.NOT_FOUND);
        }
        await tx.notificationTemplate.delete({ where: { id } });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DELETE",
                entity: "NotificationTemplate",
                entityId: id,
                oldData: { event: template.event, channel: template.channel },
            },
        });
        return { id, message: notificationTemplate_constant_1.TemplateMessages.DELETED };
    });
};
// ===============================
// PREVIEW (nothing is sent)
// ===============================
const previewTemplate = async (id, payload) => {
    const template = await getTemplateById(id);
    let variables = notification_render_1.SAMPLE_VARIABLES;
    let trackingNumber = null;
    if (payload.shipmentId) {
        const context = await notification_services_1.NotificationServices.loadShipmentContext(payload.shipmentId);
        if (!context) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, notificationTemplate_constant_1.TemplateMessages.SHIPMENT_NOT_FOUND);
        }
        variables = context.variables;
        trackingNumber = context.shipment.trackingNumber;
    }
    return {
        channel: template.channel,
        event: template.event,
        usedShipment: trackingNumber,
        subject: template.subject ? (0, notification_render_1.renderTemplate)(template.subject, variables) : null,
        body: (0, notification_render_1.renderTemplate)(template.body, variables),
    };
};
// ===============================
// TEST (really sends one message with sample data and logs it)
// ===============================
const testTemplate = async (id, payload, actor) => {
    const template = await getTemplateById(id);
    const recipient = payload.recipient.trim();
    if (template.channel === client_1.NotificationChannel.EMAIL) {
        if (!/^\S+@\S+\.\S+$/.test(recipient)) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, notificationTemplate_constant_1.TemplateMessages.BAD_EMAIL);
        }
    }
    else if (!/^\+?[0-9][0-9\s-]{6,18}$/.test(recipient)) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, notificationTemplate_constant_1.TemplateMessages.BAD_PHONE);
    }
    const log = await notification_services_1.NotificationServices.deliver({
        shipmentId: null,
        customerId: null,
        event: template.event,
        channel: template.channel,
        recipient,
        subject: template.subject ? (0, notification_render_1.renderTemplate)(template.subject, notification_render_1.SAMPLE_VARIABLES) : null,
        body: `[TEST] ${(0, notification_render_1.renderTemplate)(template.body, notification_render_1.SAMPLE_VARIABLES)}`,
    });
    await prisma_1.default.auditLog.create({
        data: {
            userId: actor.id,
            action: "TEST",
            entity: "NotificationTemplate",
            entityId: id,
            newData: { recipient, status: log.status },
        },
    });
    return log;
};
exports.NotificationTemplateServices = {
    createTemplate,
    getAllTemplates,
    getPlaceholders,
    getTemplateById,
    updateTemplate,
    deleteTemplate,
    previewTemplate,
    testTemplate,
};
