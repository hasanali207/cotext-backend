"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardServices = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const shipment_constant_1 = require("../shipment/shipment.constant");
const shipment_helpers_1 = require("../shipment/shipment.helpers");
const report_constant_1 = require("./report.constant");
const report_helpers_1 = require("./report.helpers");
const UNPAID = [client_1.InvoiceStatus.ISSUED, client_1.InvoiceStatus.PARTIALLY_PAID];
const BILLED = [client_1.InvoiceStatus.ISSUED, client_1.InvoiceStatus.PARTIALLY_PAID, client_1.InvoiceStatus.PAID];
const LIVE_RECORDS = [client_1.ShipmentRecordStatus.BOOKED, client_1.ShipmentRecordStatus.CONFIRMED];
// ===============================
// DASHBOARD
// ===============================
const getDashboard = async (params, actor) => {
    const { from, to } = (0, report_helpers_1.parseRange)(params.from, params.to, 30);
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const relation = (0, report_helpers_1.shipmentRelation)(scope);
    const now = new Date();
    const today = (0, report_helpers_1.todayRange)(now);
    const weekAgo = new Date(now.getTime() - 7 * report_helpers_1.DAY_MS);
    // booked (not draft) in the range
    const inRange = {
        AND: [scope, { recordStatus: { not: client_1.ShipmentRecordStatus.DRAFT } }, { bookingDate: { gte: from, lte: to } }],
    };
    // real bookings that have not finished yet
    const open = {
        AND: [scope, { recordStatus: { in: LIVE_RECORDS } }, { status: { notIn: shipment_constant_1.TERMINAL_STATUSES } }],
    };
    const overdue = { AND: [open, { expectedDeliveryDate: { lt: now } }] };
    const deliveredIn = (start, end) => ({
        AND: [scope, { status: client_1.ShipmentStatus.DELIVERED }, { deliveredAt: { gte: start, lte: end } }],
    });
    const unpaidWhere = { ...relation, status: { in: UNPAID } };
    const overdueInvoiceWhere = { ...unpaidWhere, dueDate: { lt: now } };
    const [inRangeCount, openCount, overdueCount, bookedToday, deliveredToday, byStatusRows, deliveryRows, deliveredInRange, billedSum, collectedSum, unpaidSum, overdueInvoiceSum, transfersOnTheWay, awaitingConfirmation, draftShipments, draftInvoices, failedNotifications, bookedDates, deliveredDates, recentActivity,] = await Promise.all([
        prisma_1.default.shipment.count({ where: inRange }),
        prisma_1.default.shipment.count({ where: open }),
        prisma_1.default.shipment.count({ where: overdue }),
        prisma_1.default.shipment.count({
            where: {
                AND: [scope, { recordStatus: { not: client_1.ShipmentRecordStatus.DRAFT } }, { bookingDate: { gte: today.start, lte: today.end } }],
            },
        }),
        prisma_1.default.shipment.count({ where: deliveredIn(today.start, today.end) }),
        prisma_1.default.shipment.groupBy({ by: ["status"], where: inRange, _count: { _all: true } }),
        // deliveries waiting right now
        prisma_1.default.delivery.groupBy({
            by: ["status"],
            where: {
                ...relation,
                status: { in: [client_1.DeliveryStatus.ASSIGNED, client_1.DeliveryStatus.OUT_FOR_DELIVERY, client_1.DeliveryStatus.FAILED] },
            },
            _count: { _all: true },
        }),
        prisma_1.default.delivery.count({
            where: { ...relation, status: client_1.DeliveryStatus.DELIVERED, completedAt: { gte: from, lte: to } },
        }),
        // money
        prisma_1.default.invoice.aggregate({
            where: { ...relation, status: { in: BILLED }, issueDate: { gte: from, lte: to } },
            _sum: { total: true },
        }),
        prisma_1.default.payment.aggregate({
            where: { ...relation, status: client_1.PaymentStatus.COMPLETED, paymentDate: { gte: from, lte: to } },
            _sum: { amount: true },
        }),
        prisma_1.default.invoice.aggregate({ where: unpaidWhere, _count: { _all: true }, _sum: { total: true, paidAmount: true } }),
        prisma_1.default.invoice.aggregate({
            where: overdueInvoiceWhere,
            _count: { _all: true },
            _sum: { total: true, paidAmount: true },
        }),
        // tasks
        prisma_1.default.shipmentTransfer.count({ where: { ...relation, status: client_1.TransferStatus.DISPATCHED } }),
        prisma_1.default.shipment.count({ where: { AND: [scope, { recordStatus: client_1.ShipmentRecordStatus.BOOKED }] } }),
        prisma_1.default.shipment.count({ where: { AND: [scope, { recordStatus: client_1.ShipmentRecordStatus.DRAFT }] } }),
        prisma_1.default.invoice.count({ where: { ...relation, status: client_1.InvoiceStatus.DRAFT } }),
        prisma_1.default.notificationLog.count({
            where: { ...relation, status: client_1.NotificationStatus.FAILED, createdAt: { gte: weekAgo } },
        }),
        // trend: only the dates are read
        prisma_1.default.shipment.findMany({ where: inRange, select: { bookingDate: true }, take: report_constant_1.MAX_REPORT_ROWS }),
        prisma_1.default.shipment.findMany({ where: deliveredIn(from, to), select: { deliveredAt: true }, take: report_constant_1.MAX_REPORT_ROWS }),
        prisma_1.default.shipmentEvent.findMany({
            where: relation,
            orderBy: { eventTime: "desc" },
            take: report_constant_1.RECENT_ACTIVITY_LIMIT,
            select: {
                id: true,
                status: true,
                eventTime: true,
                location: true,
                isPublic: true,
                shipment: { select: { id: true, trackingNumber: true } },
                createdBy: { select: { name: true } },
            },
        }),
    ]);
    // every status present, zero when nothing
    const byStatus = Object.fromEntries(Object.values(client_1.ShipmentStatus).map((status) => [status, 0]));
    for (const row of byStatusRows)
        byStatus[row.status] = row._count._all;
    const deliveryCount = (status) => deliveryRows.find((row) => row.status === status)?._count._all ?? 0;
    // per-day trend
    const trendMap = new Map((0, report_helpers_1.eachDay)(from, to).map((day) => [day, { date: day, booked: 0, delivered: 0 }]));
    for (const row of bookedDates) {
        const found = trendMap.get((0, report_helpers_1.dayKey)(row.bookingDate));
        if (found)
            found.booked += 1;
    }
    for (const row of deliveredDates) {
        if (!row.deliveredAt)
            continue;
        const found = trendMap.get((0, report_helpers_1.dayKey)(row.deliveredAt));
        if (found)
            found.delivered += 1;
    }
    const balance = (sum) => (0, report_helpers_1.toNumber)((sum.total ?? (0, report_helpers_1.zero)()).minus(sum.paidAmount ?? (0, report_helpers_1.zero)()));
    return {
        range: (0, report_helpers_1.rangeOut)(from, to),
        shipments: {
            inRange: inRangeCount,
            open: openCount,
            overdue: overdueCount,
            bookedToday,
            deliveredToday,
            byStatus,
        },
        deliveries: {
            assigned: deliveryCount(client_1.DeliveryStatus.ASSIGNED),
            outForDelivery: deliveryCount(client_1.DeliveryStatus.OUT_FOR_DELIVERY),
            failed: deliveryCount(client_1.DeliveryStatus.FAILED),
            delivered: deliveredInRange,
        },
        billing: {
            billed: (0, report_helpers_1.toNumber)(billedSum._sum.total),
            collected: (0, report_helpers_1.toNumber)(collectedSum._sum.amount),
            outstanding: balance(unpaidSum._sum),
            unpaidInvoices: unpaidSum._count._all,
            overdueInvoices: overdueInvoiceSum._count._all,
            overdueAmount: balance(overdueInvoiceSum._sum),
        },
        // keys match the TASKS list in DashboardPage.tsx
        tasks: {
            overdueShipments: overdueCount,
            failedDeliveries: deliveryCount(client_1.DeliveryStatus.FAILED),
            overdueInvoices: overdueInvoiceSum._count._all,
            transfersOnTheWay,
            awaitingConfirmation,
            draftShipments,
            draftInvoices,
            failedNotifications,
        },
        trend: [...trendMap.values()],
        recentActivity,
    };
};
// ===============================
// QUICK SEARCH
// tracking number, manual reference, package barcode, customer name / number / phone,
// city, booking date (YYYY-MM-DD)
// ===============================
const quickSearch = async (q, actor) => {
    const term = q.trim();
    if (term.length < 2)
        return { shipments: [], customers: [] };
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const contains = { contains: term, mode: client_1.Prisma.QueryMode.insensitive };
    const person = {
        OR: [{ name: contains }, { phone: contains }, { whatsapp: contains }, { customerNumber: contains }],
    };
    const match = [
        { trackingNumber: contains },
        { manualReference: contains },
        { packages: { some: { packageNumber: contains } } },
        { sender: person },
        { receiver: person },
        { originCity: contains },
        { destinationCity: contains },
    ];
    const day = (0, report_helpers_1.dayStart)(term);
    if (day)
        match.push({ bookingDate: { gte: day, lte: (0, report_helpers_1.dayEnd)(day) } });
    const [shipments, customers] = await Promise.all([
        prisma_1.default.shipment.findMany({
            where: { AND: [scope, { OR: match }] },
            orderBy: { bookingDate: "desc" },
            take: report_constant_1.QUICK_SEARCH_LIMIT,
            select: {
                id: true,
                trackingNumber: true,
                status: true,
                recordStatus: true,
                originCity: true,
                destinationCity: true,
                bookingDate: true,
                sender: { select: { name: true } },
                receiver: { select: { name: true } },
            },
        }),
        prisma_1.default.customer.findMany({
            where: {
                OR: [
                    { name: contains },
                    { companyName: contains },
                    { customerNumber: contains },
                    { phone: contains },
                    { whatsapp: contains },
                    { email: contains },
                    { city: contains },
                ],
            },
            orderBy: [{ isFrequent: "desc" }, { name: "asc" }],
            take: report_constant_1.QUICK_SEARCH_LIMIT,
            select: { id: true, customerNumber: true, name: true, phone: true, city: true },
        }),
    ]);
    return { shipments, customers };
};
exports.DashboardServices = { getDashboard, quickSearch };
