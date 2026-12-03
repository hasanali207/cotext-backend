"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportServices = void 0;
const client_1 = require("@prisma/client");
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const shipment_constant_1 = require("../shipment/shipment.constant");
const shipment_helpers_1 = require("../shipment/shipment.helpers");
const report_constant_1 = require("./report.constant");
const report_dashboard_1 = require("./report.dashboard");
const report_helpers_1 = require("./report.helpers");
const notDraft = { recordStatus: { not: client_1.ShipmentRecordStatus.DRAFT } };
const UNPAID = [client_1.InvoiceStatus.ISSUED, client_1.InvoiceStatus.PARTIALLY_PAID];
const BILLED = [client_1.InvoiceStatus.ISSUED, client_1.InvoiceStatus.PARTIALLY_PAID, client_1.InvoiceStatus.PAID];
// a branch filter matches shipments that start, end or currently are at the branch
const branchFilter = (branchId) => branchId
    ? {
        OR: [{ originBranchId: branchId }, { destinationBranchId: branchId }, { currentBranchId: branchId }],
    }
    : {};
// ?all=true -> every row (for the frontend CSV / PDF export), no paging
const wantsAll = (value) => value === "true";
const emptyGroup = (key, text) => ({
    key,
    label: text,
    shipments: 0,
    packages: 0,
    weight: (0, report_helpers_1.zero)(),
    declaredValue: (0, report_helpers_1.zero)(),
});
const shipmentsReport = async (params, actor) => {
    const { from, to } = (0, report_helpers_1.parseRange)(params.from, params.to, 30);
    const groupBy = params.groupBy ?? "day";
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const where = {
        AND: [
            scope,
            notDraft,
            { bookingDate: { gte: from, lte: to } },
            branchFilter(params.branchId),
            {
                ...(params.status && { status: params.status }),
                ...(params.serviceTypeId && { serviceTypeId: params.serviceTypeId }),
                ...(params.cargoMode && { cargoMode: params.cargoMode }),
            },
        ],
    };
    const rows = await prisma_1.default.shipment.findMany({
        where,
        take: report_constant_1.MAX_REPORT_ROWS + 1,
        select: {
            bookingDate: true,
            status: true,
            cargoMode: true,
            destinationCity: true,
            packageCount: true,
            totalWeight: true,
            declaredValue: true,
            originBranch: { select: { id: true, name: true } },
            destinationBranch: { select: { id: true, name: true } },
            serviceType: { select: { id: true, name: true } },
        },
    });
    if (rows.length > report_constant_1.MAX_REPORT_ROWS)
        throw (0, report_helpers_1.tooMany)();
    const keyOf = (row) => {
        switch (groupBy) {
            case "week": {
                const key = (0, report_helpers_1.weekKey)(row.bookingDate);
                return { key, label: `Week of ${key}` };
            }
            case "month": {
                const key = (0, report_helpers_1.monthKey)(row.bookingDate);
                return { key, label: key };
            }
            case "status":
                return { key: row.status, label: (0, report_helpers_1.label)(row.status) };
            case "originBranch":
                return { key: row.originBranch?.id ?? "none", label: row.originBranch?.name ?? "No branch" };
            case "destinationBranch":
                return { key: row.destinationBranch?.id ?? "none", label: row.destinationBranch?.name ?? "No branch" };
            case "destinationCity":
                return { key: row.destinationCity.trim().toLowerCase(), label: row.destinationCity.trim() };
            case "serviceType":
                return { key: row.serviceType.id, label: row.serviceType.name };
            case "cargoMode":
                return { key: row.cargoMode, label: row.cargoMode };
            default: {
                const key = (0, report_helpers_1.dayKey)(row.bookingDate);
                return { key, label: key };
            }
        }
    };
    const groups = new Map();
    // days with no shipments still appear, so the table / chart has no gaps
    if (groupBy === "day") {
        for (const day of (0, report_helpers_1.eachDay)(from, to))
            groups.set(day, emptyGroup(day, day));
    }
    for (const row of rows) {
        const { key, label: text } = keyOf(row);
        const group = groups.get(key) ?? emptyGroup(key, text);
        group.shipments += 1;
        group.packages += row.packageCount;
        group.weight = group.weight.plus(row.totalWeight);
        group.declaredValue = group.declaredValue.plus(row.declaredValue ?? (0, report_helpers_1.zero)());
        groups.set(key, group);
    }
    const list = [...groups.values()].sort(report_constant_1.TIME_GROUPS.includes(groupBy) ? (a, b) => a.key.localeCompare(b.key) : (a, b) => b.shipments - a.shipments);
    return {
        range: (0, report_helpers_1.rangeOut)(from, to),
        groupBy,
        rows: list.map((item) => ({
            key: item.key,
            label: item.label,
            shipments: item.shipments,
            packages: item.packages,
            weight: (0, report_helpers_1.toNumber)(item.weight),
            declaredValue: (0, report_helpers_1.toNumber)(item.declaredValue),
        })),
        totals: {
            shipments: list.reduce((sum, item) => sum + item.shipments, 0),
            packages: list.reduce((sum, item) => sum + item.packages, 0),
            weight: (0, report_helpers_1.toNumber)(list.reduce((sum, item) => sum.plus(item.weight), (0, report_helpers_1.zero)())),
            declaredValue: (0, report_helpers_1.toNumber)(list.reduce((sum, item) => sum.plus(item.declaredValue), (0, report_helpers_1.zero)())),
        },
    };
};
const exceptionWhere = async (params, actor) => {
    const { from, to } = (0, report_helpers_1.parseRange)(params.from, params.to, 30);
    const type = params.type ?? "exceptions";
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const now = new Date();
    const booked = { bookingDate: { gte: from, lte: to } };
    const overdue = {
        expectedDeliveryDate: { lt: now },
        status: { notIn: shipment_constant_1.TERMINAL_STATUSES },
        recordStatus: { not: client_1.ShipmentRecordStatus.CANCELLED },
    };
    let typeWhere;
    switch (type) {
        case "delivered":
            typeWhere = { status: client_1.ShipmentStatus.DELIVERED, deliveredAt: { gte: from, lte: to } };
            break;
        case "returned":
            typeWhere = { AND: [booked, { status: client_1.ShipmentStatus.RETURNED }] };
            break;
        case "overdue":
            typeWhere = { AND: [booked, overdue] };
            break;
        case "delayed":
            typeWhere = { AND: [booked, { OR: [{ status: client_1.ShipmentStatus.DELAYED }, overdue] }] };
            break;
        default:
            typeWhere = { AND: [booked, { status: { in: report_constant_1.PROBLEM_STATUSES } }] };
    }
    const where = {
        AND: [
            scope,
            notDraft,
            typeWhere,
            branchFilter(params.branchId),
            params.status ? { status: params.status } : {},
        ],
    };
    return { where, type, from, to, now };
};
const exceptionSelect = {
    id: true,
    trackingNumber: true,
    status: true,
    originCity: true,
    destinationCity: true,
    bookingDate: true,
    expectedDeliveryDate: true,
    deliveredAt: true,
    sender: { select: { name: true, phone: true } },
    receiver: { select: { name: true, phone: true } },
    currentBranch: { select: { name: true } },
};
const withDaysLate = (row, now) => {
    const expected = row.expectedDeliveryDate?.getTime();
    const end = row.deliveredAt?.getTime() ?? now.getTime();
    return { ...row, daysLate: expected && end > expected ? Math.ceil((end - expected) / report_helpers_1.DAY_MS) : 0 };
};
const exceptionsReport = async (params, options, actor) => {
    const all = wantsAll(params.all);
    const pagination = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { where, type, from, to, now } = await exceptionWhere(params, actor);
    const [total, byStatus] = await Promise.all([
        prisma_1.default.shipment.count({ where }),
        prisma_1.default.shipment.groupBy({ by: ["status"], where, _count: { _all: true } }),
    ]);
    if (all && total > report_constant_1.MAX_EXPORT_ROWS)
        throw (0, report_helpers_1.tooMany)();
    const rows = await prisma_1.default.shipment.findMany({
        where,
        skip: all ? 0 : pagination.skip,
        take: all ? report_constant_1.MAX_EXPORT_ROWS : pagination.limit,
        orderBy: type === "delivered" ? { deliveredAt: "desc" } : { bookingDate: "desc" },
        select: exceptionSelect,
    });
    return {
        type,
        range: (0, report_helpers_1.rangeOut)(from, to),
        meta: {
            page: all ? 1 : pagination.page,
            limit: all ? total : pagination.limit,
            total,
        },
        summary: byStatus
            .map((item) => ({ status: item.status, count: item._count._all }))
            .sort((a, b) => b.count - a.count),
        data: rows.map((row) => withDaysLate(row, now)),
    };
};
const revenueReport = async (params, actor) => {
    const { from, to } = (0, report_helpers_1.parseRange)(params.from, params.to, 30);
    const groupBy = params.groupBy ?? "day";
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const relation = (0, report_helpers_1.shipmentRelation)(scope);
    const invoiceWhere = {
        ...relation,
        status: { in: BILLED },
        issueDate: { gte: from, lte: to },
    };
    const paymentWhere = {
        ...relation,
        status: client_1.PaymentStatus.COMPLETED,
        paymentDate: { gte: from, lte: to },
    };
    let rows = [];
    if (groupBy === "day" || groupBy === "month") {
        const bucket = groupBy === "day" ? report_helpers_1.dayKey : report_helpers_1.monthKey;
        const [invoices, payments] = await Promise.all([
            prisma_1.default.invoice.findMany({
                where: invoiceWhere,
                select: { issueDate: true, total: true },
                take: report_constant_1.MAX_REPORT_ROWS + 1,
            }),
            prisma_1.default.payment.findMany({
                where: paymentWhere,
                select: { paymentDate: true, amount: true },
                take: report_constant_1.MAX_REPORT_ROWS + 1,
            }),
        ]);
        if (invoices.length > report_constant_1.MAX_REPORT_ROWS || payments.length > report_constant_1.MAX_REPORT_ROWS)
            throw (0, report_helpers_1.tooMany)();
        const map = new Map();
        if (groupBy === "day") {
            for (const day of (0, report_helpers_1.eachDay)(from, to))
                map.set(day, { billed: (0, report_helpers_1.zero)(), collected: (0, report_helpers_1.zero)() });
        }
        const entry = (key) => {
            const found = map.get(key) ?? { billed: (0, report_helpers_1.zero)(), collected: (0, report_helpers_1.zero)() };
            map.set(key, found);
            return found;
        };
        for (const item of invoices) {
            const found = entry(bucket(item.issueDate));
            found.billed = found.billed.plus(item.total);
        }
        for (const item of payments) {
            const found = entry(bucket(item.paymentDate));
            found.collected = found.collected.plus(item.amount);
        }
        rows = [...map.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([key, value]) => ({
            key,
            label: key,
            billed: (0, report_helpers_1.toNumber)(value.billed),
            collected: (0, report_helpers_1.toNumber)(value.collected),
            outstanding: null,
        }));
    }
    else if (groupBy === "method") {
        const groups = await prisma_1.default.payment.groupBy({
            by: ["method"],
            where: paymentWhere,
            _sum: { amount: true },
            orderBy: { _sum: { amount: "desc" } },
        });
        rows = groups.map((item) => ({
            key: item.method,
            label: (0, report_helpers_1.label)(item.method),
            billed: null,
            collected: (0, report_helpers_1.toNumber)(item._sum.amount),
            outstanding: null,
        }));
    }
    else {
        // customer: top 20 by billed amount in the range
        const groups = await prisma_1.default.invoice.groupBy({
            by: ["customerId"],
            where: invoiceWhere,
            _sum: { total: true, paidAmount: true },
            orderBy: { _sum: { total: "desc" } },
            take: 20,
        });
        const customers = await prisma_1.default.customer.findMany({
            where: { id: { in: groups.map((item) => item.customerId) } },
            select: { id: true, name: true, customerNumber: true },
        });
        const names = new Map(customers.map((item) => [item.id, `${item.name} (${item.customerNumber})`]));
        rows = groups.map((item) => {
            const billed = item._sum.total ?? (0, report_helpers_1.zero)();
            const paid = item._sum.paidAmount ?? (0, report_helpers_1.zero)();
            return {
                key: item.customerId,
                label: names.get(item.customerId) ?? item.customerId,
                billed: (0, report_helpers_1.toNumber)(billed),
                collected: (0, report_helpers_1.toNumber)(paid),
                outstanding: (0, report_helpers_1.toNumber)(billed.minus(paid)),
            };
        });
    }
    const [billedSum, collectedSum, unpaidSum] = await Promise.all([
        prisma_1.default.invoice.aggregate({ where: invoiceWhere, _sum: { total: true } }),
        prisma_1.default.payment.aggregate({ where: paymentWhere, _sum: { amount: true } }),
        // owed right now, not limited to the range
        prisma_1.default.invoice.aggregate({
            where: { ...relation, status: { in: UNPAID } },
            _sum: { total: true, paidAmount: true },
        }),
    ]);
    return {
        range: (0, report_helpers_1.rangeOut)(from, to),
        groupBy,
        rows,
        totals: {
            billed: (0, report_helpers_1.toNumber)(billedSum._sum.total),
            collected: (0, report_helpers_1.toNumber)(collectedSum._sum.amount),
            outstandingNow: (0, report_helpers_1.toNumber)((unpaidSum._sum.total ?? (0, report_helpers_1.zero)()).minus(unpaidSum._sum.paidAmount ?? (0, report_helpers_1.zero)())),
        },
    };
};
// ===============================
// OUTSTANDING PAYMENTS: unpaid invoices with aging (date range does not apply)
// ===============================
const AGING = [
    { bucket: "Not due", min: 0, max: 0 },
    { bucket: "1-30 days", min: 1, max: 30 },
    { bucket: "31-60 days", min: 31, max: 60 },
    { bucket: "61-90 days", min: 61, max: 90 },
    { bucket: "Over 90 days", min: 91, max: Number.POSITIVE_INFINITY },
];
const outstandingReport = async (params, options, actor) => {
    const all = wantsAll(params.all);
    const pagination = paginationHelper_1.paginationHelper.calculatePagination(options);
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const relation = (0, report_helpers_1.shipmentRelation)(scope);
    const now = new Date();
    const invoices = await prisma_1.default.invoice.findMany({
        where: { ...relation, status: { in: UNPAID }, ...(params.customerId ? { customerId: params.customerId } : {}) },
        take: report_constant_1.MAX_REPORT_ROWS + 1,
        select: {
            id: true,
            invoiceNumber: true,
            issueDate: true,
            dueDate: true,
            total: true,
            paidAmount: true,
            currency: true,
            customer: { select: { id: true, name: true, phone: true } },
            shipment: { select: { id: true, trackingNumber: true } },
        },
    });
    if (invoices.length > report_constant_1.MAX_REPORT_ROWS)
        throw (0, report_helpers_1.tooMany)();
    // most overdue first, then the biggest balance
    const rows = invoices
        .map((item) => {
        const balance = item.total.minus(item.paidAmount);
        const daysOverdue = item.dueDate && item.dueDate.getTime() < now.getTime()
            ? Math.ceil((now.getTime() - item.dueDate.getTime()) / report_helpers_1.DAY_MS)
            : 0;
        return { ...item, balance, daysOverdue };
    })
        .sort((a, b) => b.daysOverdue - a.daysOverdue || b.balance.comparedTo(a.balance));
    if (all && rows.length > report_constant_1.MAX_EXPORT_ROWS)
        throw (0, report_helpers_1.tooMany)();
    const sumOf = (list) => (0, report_helpers_1.toNumber)(list.reduce((sum, row) => sum.plus(row.balance), (0, report_helpers_1.zero)()));
    const aging = AGING.map((range) => {
        const inRange = rows.filter((row) => row.daysOverdue >= range.min && row.daysOverdue <= range.max);
        return { bucket: range.bucket, count: inRange.length, amount: sumOf(inRange) };
    });
    const byCustomer = new Map();
    for (const row of rows) {
        const found = byCustomer.get(row.customer.id) ?? {
            customerId: row.customer.id,
            name: row.customer.name,
            count: 0,
            amount: (0, report_helpers_1.zero)(),
        };
        found.count += 1;
        found.amount = found.amount.plus(row.balance);
        byCustomer.set(row.customer.id, found);
    }
    const pageRows = all ? rows : rows.slice(pagination.skip, pagination.skip + pagination.limit);
    return {
        asOf: now,
        meta: {
            page: all ? 1 : pagination.page,
            limit: all ? rows.length : pagination.limit,
            total: rows.length,
        },
        totals: {
            invoices: rows.length,
            outstanding: sumOf(rows),
            overdue: sumOf(rows.filter((row) => row.daysOverdue > 0)),
        },
        aging,
        byCustomer: [...byCustomer.values()]
            .sort((a, b) => b.amount.comparedTo(a.amount))
            .slice(0, 20)
            .map((item) => ({ ...item, amount: (0, report_helpers_1.toNumber)(item.amount) })),
        data: pageRows.map((row) => ({
            id: row.id,
            invoiceNumber: row.invoiceNumber,
            issueDate: row.issueDate,
            dueDate: row.dueDate,
            currency: row.currency,
            total: (0, report_helpers_1.toNumber)(row.total),
            paid: (0, report_helpers_1.toNumber)(row.paidAmount),
            balance: (0, report_helpers_1.toNumber)(row.balance),
            daysOverdue: row.daysOverdue,
            customer: row.customer,
            shipment: row.shipment,
        })),
    };
};
exports.ReportServices = {
    getDashboard: report_dashboard_1.DashboardServices.getDashboard,
    quickSearch: report_dashboard_1.DashboardServices.quickSearch,
    shipmentsReport,
    exceptionsReport,
    revenueReport,
    outstandingReport,
};
