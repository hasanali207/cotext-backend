"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PublicTrackingServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const companySetting_services_1 = require("../companySetting/companySetting.services");
const shipment_constant_1 = require("../shipment/shipment.constant");
const statusSetting_constant_1 = require("../statusSetting/statusSetting.constant");
const statusSetting_services_1 = require("../statusSetting/statusSetting.services");
const publicTracking_constant_1 = require("./publicTracking.constant");
// Labels, colors and visibility come from the Status Setting module
// (the standard values are used until the settings exist).
const loadStatusInfo = async () => {
    const rows = await prisma_1.default.statusSetting.findMany();
    const list = rows.length > 0
        ? rows.map((row) => ({
            status: row.status,
            label: row.publicLabel || row.label,
            color: row.color,
            sortOrder: row.sortOrder,
            isException: row.isException,
            isPublicVisible: row.isPublicVisible,
            isActive: row.isActive,
        }))
        : statusSetting_constant_1.DEFAULT_STATUS_SETTINGS.map((item) => ({
            status: item.status,
            label: item.publicLabel,
            color: item.color,
            sortOrder: item.sortOrder,
            isException: item.isException,
            isPublicVisible: true,
            isActive: true,
        }));
    return new Map(list.map((item) => [item.status, item]));
};
// Everything the tracking page needs besides the shipment: branding + status flow
const getTrackingConfig = async () => {
    const [company, statuses] = await Promise.all([
        companySetting_services_1.CompanySettingServices.getPublicCompanySetting(),
        statusSetting_services_1.StatusSettingServices.getPublicStatusFlow(),
    ]);
    return { company, statuses };
};
// ===============================
// TRACK
// Only public-safe fields leave the server: no names, phones, addresses, notes,
// branch names, prices or invoices. Draft shipments do not exist for the public.
// ===============================
const trackShipment = async (code) => {
    const value = code.trim().toUpperCase();
    // a package barcode (<tracking number>-01) finds its shipment too
    const scannedPackage = await prisma_1.default.package.findUnique({
        where: { packageNumber: value },
        select: { shipmentId: true },
    });
    const shipment = await prisma_1.default.shipment.findFirst({
        where: scannedPackage ? { id: scannedPackage.shipmentId } : { trackingNumber: value },
        select: {
            id: true,
            trackingNumber: true,
            status: true,
            recordStatus: true,
            cargoMode: true,
            originCity: true,
            originCountry: true,
            destinationCity: true,
            destinationCountry: true,
            bookingDate: true,
            expectedDeliveryDate: true,
            deliveredAt: true,
            packageCount: true,
            serviceType: { select: { name: true } },
        },
    });
    if (!shipment || shipment.recordStatus === client_1.ShipmentRecordStatus.DRAFT) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, publicTracking_constant_1.PublicTrackingMessages.NOT_FOUND);
    }
    const [statusMap, events] = await Promise.all([
        loadStatusInfo(),
        prisma_1.default.shipmentEvent.findMany({
            where: { shipmentId: shipment.id },
            orderBy: { eventTime: "desc" },
            select: {
                status: true,
                isPublic: true,
                location: true,
                publicNote: true,
                eventTime: true,
                branch: { select: { city: true } },
            },
        }),
    ]);
    const info = (status) => statusMap.get(status);
    // history: only events marked public, whose status is allowed on the public page
    const history = events
        .filter((event) => event.isPublic && info(event.status)?.isPublicVisible !== false)
        .map((event) => ({
        status: event.status,
        label: info(event.status)?.label ?? event.status.replaceAll("_", " "),
        color: info(event.status)?.color ?? null,
        location: event.location || event.branch?.city || null,
        note: event.publicNote,
        time: event.eventTime,
    }));
    // progress bar: the normal flow, with the steps already reached marked
    const reachedIndex = events.reduce((max, event) => Math.max(max, shipment_constant_1.FLOW_STATUSES.indexOf(event.status)), shipment_constant_1.FLOW_STATUSES.indexOf(shipment.status));
    const steps = [...statusMap.values()]
        .filter((item) => !item.isException && item.isActive && item.isPublicVisible)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item) => ({
        status: item.status,
        label: item.label,
        reached: shipment_constant_1.FLOW_STATUSES.indexOf(item.status) <= reachedIndex,
        current: item.status === shipment.status,
    }));
    const current = info(shipment.status);
    return {
        trackingNumber: shipment.trackingNumber,
        searchedBy: scannedPackage ? "PACKAGE" : "TRACKING_NUMBER",
        status: {
            code: shipment.status,
            label: current?.label ?? shipment.status.replaceAll("_", " "),
            color: current?.color ?? null,
            isException: current?.isException ?? false,
        },
        service: shipment.serviceType.name,
        cargoMode: shipment.cargoMode,
        origin: { city: shipment.originCity, country: shipment.originCountry },
        destination: { city: shipment.destinationCity, country: shipment.destinationCountry },
        bookingDate: shipment.bookingDate,
        expectedDeliveryDate: shipment.expectedDeliveryDate,
        deliveredAt: shipment.deliveredAt,
        packageCount: shipment.packageCount,
        lastUpdated: history[0]?.time ?? shipment.bookingDate,
        steps,
        events: history,
    };
};
exports.PublicTrackingServices = {
    getTrackingConfig,
    trackShipment,
};
