"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const shipment_helpers_1 = require("../shipment/shipment.helpers");
const statusSetting_constant_1 = require("../statusSetting/statusSetting.constant");
const notification_constant_1 = require("./notification.constant");
const notification_provider_1 = require("./notification.provider");
const notification_render_1 = require("./notification.render");
// ===============================
// SHARED SELECTS
// ===============================
const listInclude = {
    shipment: { select: { id: true, trackingNumber: true, status: true } },
    customer: { select: { id: true, customerNumber: true, name: true } },
};
// The contact detail each channel needs
const recipientFor = (channel, person) => {
    if (channel === client_1.NotificationChannel.EMAIL)
        return person.email;
    if (channel === client_1.NotificationChannel.WHATSAPP)
        return person.whatsapp || person.phone;
    return person.phone;
};
const personSelect = { select: { id: true, name: true, email: true, phone: true, whatsapp: true } };
const formatDate = (date) => date
    ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "";
// {{trackingNumber}}, {{status}}, ... for one shipment
const loadShipmentContext = async (shipmentId) => {
    const shipment = await prisma_1.default.shipment.findUnique({
        where: { id: shipmentId },
        select: {
            id: true,
            trackingNumber: true,
            status: true,
            recordStatus: true,
            originCity: true,
            destinationCity: true,
            expectedDeliveryDate: true,
            sender: personSelect,
            receiver: personSelect,
        },
    });
    if (!shipment)
        return null;
    const [statusSetting, company] = await Promise.all([
        prisma_1.default.statusSetting.findUnique({ where: { status: shipment.status } }),
        prisma_1.default.companySetting.findUnique({ where: { id: "default" }, select: { companyName: true } }),
    ]);
    const trackingPage = process.env.TRACKING_PAGE_URL?.trim();
    const variables = {
        trackingNumber: shipment.trackingNumber,
        status: statusSetting?.publicLabel ||
            statusSetting?.label ||
            shipment.status.replaceAll("_", " ").toLowerCase(),
        senderName: shipment.sender.name,
        receiverName: shipment.receiver.name,
        originCity: shipment.originCity,
        destinationCity: shipment.destinationCity,
        expectedDeliveryDate: formatDate(shipment.expectedDeliveryDate),
        trackingUrl: trackingPage
            ? `${trackingPage}${trackingPage.includes("?") ? "&" : "?"}number=${shipment.trackingNumber}`
            : "",
        companyName: company?.companyName ?? "",
    };
    return { shipment, variables };
};
// Creates the log (PENDING), sends through the provider, then marks it SENT or FAILED
const deliver = async (data) => {
    const log = await prisma_1.default.notificationLog.create({
        data: { ...data, status: client_1.NotificationStatus.PENDING },
    });
    try {
        const result = await (0, notification_provider_1.sendThroughProvider)({
            channel: data.channel,
            recipient: data.recipient,
            subject: data.subject,
            body: data.body,
        });
        return prisma_1.default.notificationLog.update({
            where: { id: log.id },
            data: {
                status: client_1.NotificationStatus.SENT,
                providerRef: result.providerRef,
                sentAt: new Date(),
                error: null,
            },
            include: listInclude,
        });
    }
    catch (error) {
        return prisma_1.default.notificationLog.update({
            where: { id: log.id },
            data: {
                status: client_1.NotificationStatus.FAILED,
                error: String(error?.message ?? error).slice(0, 500),
            },
            include: listInclude,
        });
    }
};
// Sends one event of one shipment to the right people on every active channel
const sendEvent = async (shipmentId, event, options) => {
    const context = await loadShipmentContext(shipmentId);
    if (!context) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, notification_constant_1.NotificationMessages.SHIPMENT_NOT_FOUND);
    }
    const { shipment, variables } = context;
    if (shipment.recordStatus === client_1.ShipmentRecordStatus.DRAFT) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, notification_constant_1.NotificationMessages.SHIPMENT_DRAFT);
    }
    const templates = await prisma_1.default.notificationTemplate.findMany({
        where: {
            event,
            isActive: true,
            ...(options.channels ? { channel: { in: options.channels } } : {}),
        },
    });
    const parties = options.parties ?? notification_constant_1.EVENT_RECIPIENTS[event];
    const logs = [];
    const skipped = [];
    const since = new Date(Date.now() - notification_constant_1.DEDUPE_WINDOW_HOURS * 60 * 60 * 1000);
    for (const template of templates) {
        for (const party of parties) {
            const person = party === "SENDER" ? shipment.sender : shipment.receiver;
            const recipient = recipientFor(template.channel, person);
            if (!recipient) {
                skipped.push({ channel: template.channel, party, reason: "No contact detail on file" });
                continue;
            }
            const body = (0, notification_render_1.renderTemplate)(template.body, variables);
            const subject = template.subject ? (0, notification_render_1.renderTemplate)(template.subject, variables) : null;
            if (options.dedupe) {
                const duplicate = await prisma_1.default.notificationLog.findFirst({
                    where: {
                        shipmentId,
                        event,
                        channel: template.channel,
                        recipient,
                        body,
                        status: { in: [client_1.NotificationStatus.SENT, client_1.NotificationStatus.PENDING] },
                        createdAt: { gte: since },
                    },
                    select: { id: true },
                });
                if (duplicate) {
                    skipped.push({ channel: template.channel, party, reason: "Already sent recently" });
                    continue;
                }
            }
            logs.push(await deliver({
                shipmentId,
                customerId: person.id,
                event,
                channel: template.channel,
                recipient,
                subject,
                body,
            }));
        }
    }
    return { templates: templates.length, logs, skipped };
};
// ===============================
// AUTOMATIC NOTIFICATION (called after a shipment status change)
// Never throws: a notification problem must not break the shipment update.
// Respects the "notify customer" switch of the status setting.
// ===============================
const notifyShipmentEvent = async (shipmentId) => {
    const shipment = await prisma_1.default.shipment.findUnique({
        where: { id: shipmentId },
        select: { status: true, recordStatus: true },
    });
    if (!shipment || shipment.recordStatus === client_1.ShipmentRecordStatus.DRAFT)
        return;
    const event = notification_constant_1.STATUS_TO_EVENT[shipment.status];
    if (!event)
        return;
    const setting = await prisma_1.default.statusSetting.findUnique({ where: { status: shipment.status } });
    const notify = setting
        ? setting.notifyCustomer
        : (statusSetting_constant_1.DEFAULT_STATUS_SETTINGS.find((item) => item.status === shipment.status)?.notifyCustomer ?? false);
    if (!notify)
        return;
    await sendEvent(shipmentId, event, { dedupe: true });
};
// Fire and forget wrapper used by the controllers
const notifyShipmentStatus = (shipmentId) => {
    void notifyShipmentEvent(shipmentId).catch((error) => {
        console.error("NOTIFICATION ERROR:", error?.message ?? error);
    });
};
// ===============================
// MANUAL SEND
// ===============================
const sendNotification = async (payload, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const allowed = await prisma_1.default.shipment.findFirst({
        where: { AND: [{ id: payload.shipmentId }, scope] },
        select: { id: true },
    });
    if (!allowed) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, notification_constant_1.NotificationMessages.SHIPMENT_NOT_FOUND);
    }
    const result = await sendEvent(payload.shipmentId, payload.event, {
        channels: payload.channels,
        parties: payload.recipients,
        dedupe: false,
    });
    if (result.templates === 0) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, notification_constant_1.NotificationMessages.NO_TEMPLATE);
    }
    if (result.logs.length === 0) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, notification_constant_1.NotificationMessages.NO_RECIPIENT);
    }
    await prisma_1.default.auditLog.create({
        data: {
            userId: actor.id,
            action: "SEND",
            entity: "Notification",
            entityId: payload.shipmentId,
            newData: {
                event: payload.event,
                sent: result.logs.filter((log) => log.status === client_1.NotificationStatus.SENT).length,
                failed: result.logs.filter((log) => log.status === client_1.NotificationStatus.FAILED).length,
            },
        },
    });
    return { logs: result.logs, skipped: result.skipped };
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const logScope = async (actor) => {
    // owner and admin see every log (also test messages without a shipment)
    if (actor.role !== client_1.UserRole.BRANCH_STAFF)
        return {};
    return { shipment: await (0, shipment_helpers_1.getActorScope)(actor) };
};
const getAllNotifications = async (params, options, actor) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, shipmentId, customerId, event, channel, status, from, to } = params;
    const conditions = [await logScope(actor)];
    if (searchTerm) {
        const contains = { contains: searchTerm, mode: "insensitive" };
        conditions.push({
            OR: [
                { recipient: contains },
                { subject: contains },
                { body: contains },
                { shipment: { trackingNumber: contains } },
                { customer: { name: contains } },
            ],
        });
    }
    conditions.push({
        ...(shipmentId && { shipmentId }),
        ...(customerId && { customerId }),
        ...(event && { event }),
        ...(channel && { channel }),
        ...(status && { status }),
        ...((from || to) && {
            createdAt: {
                ...(from && { gte: new Date(from) }),
                ...(to && { lte: new Date(to) }),
            },
        }),
    });
    const where = { AND: conditions };
    const orderBy = sortBy && sortOrder && notification_constant_1.NOTIFICATION_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [data, total, grouped] = await Promise.all([
        prisma_1.default.notificationLog.findMany({ where, skip, take: limit, orderBy, include: listInclude }),
        prisma_1.default.notificationLog.count({ where }),
        prisma_1.default.notificationLog.groupBy({ by: ["status"], where, _count: { _all: true } }),
    ]);
    const counts = { PENDING: 0, SENT: 0, FAILED: 0 };
    for (const group of grouped)
        counts[group.status] = group._count._all;
    return { meta: { page, limit, total }, counts, data };
};
// ===============================
// GET BY ID
// ===============================
const getNotificationById = async (id, actor) => {
    const log = await prisma_1.default.notificationLog.findFirst({
        where: { AND: [{ id }, await logScope(actor)] },
        include: listInclude,
    });
    if (!log) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, notification_constant_1.NotificationMessages.NOT_FOUND);
    }
    return log;
};
// ===============================
// RETRY (a failed message, same text and recipient)
// ===============================
const retryNotification = async (id, actor) => {
    const log = await prisma_1.default.notificationLog.findFirst({
        where: { AND: [{ id }, await logScope(actor)] },
    });
    if (!log) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, notification_constant_1.NotificationMessages.NOT_FOUND);
    }
    if (log.status !== client_1.NotificationStatus.FAILED) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, notification_constant_1.NotificationMessages.ONLY_FAILED_RETRY);
    }
    try {
        const result = await (0, notification_provider_1.sendThroughProvider)({
            channel: log.channel,
            recipient: log.recipient,
            subject: log.subject,
            body: log.body,
        });
        return prisma_1.default.notificationLog.update({
            where: { id },
            data: {
                status: client_1.NotificationStatus.SENT,
                providerRef: result.providerRef,
                sentAt: new Date(),
                error: null,
            },
            include: listInclude,
        });
    }
    catch (error) {
        return prisma_1.default.notificationLog.update({
            where: { id },
            data: { error: String(error?.message ?? error).slice(0, 500) },
            include: listInclude,
        });
    }
};
exports.NotificationServices = {
    notifyShipmentStatus,
    notifyShipmentEvent,
    sendNotification,
    getAllNotifications,
    getNotificationById,
    retryNotification,
    // used by the template module (test message and preview)
    loadShipmentContext,
    deliver,
};
