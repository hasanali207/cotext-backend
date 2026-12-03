"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomerServices = void 0;
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const customer_constant_1 = require("./customer.constant");
// "" / "   " -> null, otherwise trimmed string
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
// Emails are stored lowercase
const toNullableEmail = (value) => toNullable(value)?.toLowerCase() ?? null;
// CUS-000001 (prefix comes from CompanySetting.customerPrefix, default CUS)
const generateCustomerNumber = async (tx) => {
    const sequence = await tx.sequence.upsert({
        where: { key: customer_constant_1.CUSTOMER_SEQUENCE_KEY },
        update: { lastValue: { increment: 1 } },
        create: { key: customer_constant_1.CUSTOMER_SEQUENCE_KEY, lastValue: 1 },
    });
    const setting = await tx.companySetting.findUnique({
        where: { id: "default" },
        select: { customerPrefix: true },
    });
    const prefix = setting?.customerPrefix || "CUS";
    return `${prefix}-${String(sequence.lastValue).padStart(6, "0")}`;
};
// ===============================
// CREATE
// ===============================
const createCustomer = async (payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const customerNumber = await generateCustomerNumber(tx);
        const customer = await tx.customer.create({
            data: {
                customerNumber,
                name: payload.name.trim(),
                companyName: toNullable(payload.companyName),
                phone: payload.phone.trim(),
                whatsapp: toNullable(payload.whatsapp),
                email: toNullableEmail(payload.email),
                country: toNullable(payload.country),
                city: toNullable(payload.city),
                address: toNullable(payload.address),
                notes: toNullable(payload.notes),
                isFrequent: payload.isFrequent ?? false,
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CREATE",
                entity: "Customer",
                entityId: customer.id,
                newData: {
                    customerNumber: customer.customerNumber,
                    name: customer.name,
                    phone: customer.phone,
                },
            },
        });
        return customer;
    });
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllCustomers = async (params, options) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, country, city, isFrequent, isActive } = params;
    const where = {
        ...(searchTerm && {
            OR: customer_constant_1.CUSTOMER_SEARCHABLE_FIELDS.map((field) => ({
                [field]: { contains: searchTerm, mode: "insensitive" },
            })),
        }),
        ...(country && { country: { equals: country, mode: "insensitive" } }),
        ...(city && { city: { equals: city, mode: "insensitive" } }),
        ...(isFrequent !== undefined && {
            isFrequent: String(isFrequent) === "true",
        }),
        ...(isActive !== undefined && {
            isActive: String(isActive) === "true",
        }),
    };
    const orderBy = sortBy && sortOrder && customer_constant_1.CUSTOMER_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [data, total] = await Promise.all([
        prisma_1.default.customer.findMany({
            where,
            skip,
            take: limit,
            orderBy,
            include: {
                _count: {
                    select: { sentShipments: true, receivedShipments: true },
                },
            },
        }),
        prisma_1.default.customer.count({ where }),
    ]);
    return {
        meta: { page, limit, total },
        data,
    };
};
// ===============================
// GET BY ID
// ===============================
const recentShipmentSelect = {
    take: 5,
    orderBy: { bookingDate: "desc" },
    select: {
        id: true,
        trackingNumber: true,
        status: true,
        bookingDate: true,
        originCity: true,
        destinationCity: true,
    },
};
const getCustomerById = async (id) => {
    const customer = await prisma_1.default.customer.findUnique({
        where: { id },
        include: {
            sentShipments: recentShipmentSelect,
            receivedShipments: recentShipmentSelect,
            _count: {
                select: { sentShipments: true, receivedShipments: true, invoices: true },
            },
        },
    });
    if (!customer) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, customer_constant_1.CustomerMessages.NOT_FOUND);
    }
    return customer;
};
// ===============================
// SHIPMENT HISTORY (sent + received, paginated)
// ===============================
const getCustomerShipments = async (id, options) => {
    const customer = await prisma_1.default.customer.findUnique({
        where: { id },
        select: { id: true },
    });
    if (!customer) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, customer_constant_1.CustomerMessages.NOT_FOUND);
    }
    const { limit, page, skip } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const where = {
        OR: [{ senderId: id }, { receiverId: id }],
    };
    const [rows, total] = await Promise.all([
        prisma_1.default.shipment.findMany({
            where,
            skip,
            take: limit,
            orderBy: { bookingDate: "desc" },
            select: {
                id: true,
                trackingNumber: true,
                status: true,
                recordStatus: true,
                bookingDate: true,
                expectedDeliveryDate: true,
                originCity: true,
                destinationCity: true,
                packageCount: true,
                totalWeight: true,
                senderId: true,
                receiverId: true,
                sender: { select: { id: true, name: true } },
                receiver: { select: { id: true, name: true } },
            },
        }),
        prisma_1.default.shipment.count({ where }),
    ]);
    const data = rows.map((shipment) => ({
        ...shipment,
        direction: shipment.senderId === id ? "SENT" : "RECEIVED",
    }));
    return {
        meta: { page, limit, total },
        data,
    };
};
// ===============================
// UPDATE
// ===============================
const updateCustomer = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await tx.customer.findUnique({ where: { id } });
        if (!old) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, customer_constant_1.CustomerMessages.NOT_FOUND);
        }
        const data = {};
        for (const key of customer_constant_1.CUSTOMER_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            if (typeof value === "string") {
                if (key === "email") {
                    data[key] = toNullableEmail(value);
                }
                else if (customer_constant_1.CUSTOMER_NULLABLE_FIELDS.includes(key)) {
                    data[key] = toNullable(value);
                }
                else {
                    data[key] = value.trim();
                }
            }
            else {
                data[key] = value;
            }
        }
        const updated = await tx.customer.update({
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
                entity: "Customer",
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
const deleteCustomer = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const customer = await tx.customer.findUnique({
            where: { id },
            include: {
                _count: {
                    select: { sentShipments: true, receivedShipments: true, invoices: true },
                },
            },
        });
        if (!customer) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, customer_constant_1.CustomerMessages.NOT_FOUND);
        }
        // Never silently drop history: block delete when the customer is referenced.
        const inUse = Object.values(customer._count).some((count) => count > 0) ||
            Boolean(customer.userId);
        if (inUse) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, customer_constant_1.CustomerMessages.IN_USE);
        }
        await tx.customer.delete({ where: { id } });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DELETE",
                entity: "Customer",
                entityId: id,
                oldData: {
                    customerNumber: customer.customerNumber,
                    name: customer.name,
                    phone: customer.phone,
                },
            },
        });
        return { id, message: customer_constant_1.CustomerMessages.DELETED };
    });
};
exports.CustomerServices = {
    createCustomer,
    getAllCustomers,
    getCustomerById,
    getCustomerShipments,
    updateCustomer,
    deleteCustomer,
};
