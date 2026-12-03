"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PackageServices = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const shipment_constant_1 = require("../shipment/shipment.constant");
const shipment_helpers_1 = require("../shipment/shipment.helpers");
const package_constant_1 = require("./package.constant");
// ===============================
// SHARED SELECTS
// ===============================
const shipmentRef = {
    select: {
        id: true,
        trackingNumber: true,
        status: true,
        recordStatus: true,
        currentBranchId: true,
    },
};
const locationRef = {
    select: {
        id: true,
        code: true,
        description: true,
        branch: { select: { id: true, code: true, name: true } },
    },
};
const listInclude = {
    shipment: shipmentRef,
    location: locationRef,
};
const detailInclude = {
    shipment: shipmentRef,
    location: locationRef,
    exceptions: {
        orderBy: { createdAt: "desc" },
        include: { reportedBy: { select: { id: true, name: true } } },
    },
};
// ===============================
// SMALL HELPERS
// ===============================
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
const assertPackagesEditable = (shipment) => {
    if (shipment.recordStatus === client_1.ShipmentRecordStatus.CANCELLED ||
        !package_constant_1.PACKAGE_EDITABLE_SHIPMENT_STATUSES.includes(shipment.status)) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, package_constant_1.PackageMessages.LOCKED);
    }
};
// Location must exist, be active and (when the shipment is at a branch) belong to it
const assertLocation = async (tx, locationId, currentBranchId) => {
    const location = await tx.warehouseLocation.findUnique({
        where: { id: locationId },
        select: { id: true, code: true, isActive: true, branchId: true },
    });
    if (!location) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, package_constant_1.PackageMessages.LOCATION_NOT_FOUND);
    }
    if (!location.isActive) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, package_constant_1.PackageMessages.LOCATION_INACTIVE);
    }
    if (currentBranchId && location.branchId !== currentBranchId) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, package_constant_1.PackageMessages.LOCATION_OTHER_BRANCH);
    }
    return location;
};
// Branch staff only reach packages of shipments they are allowed to see
const findAccessiblePackage = async (tx, id, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const found = await tx.package.findFirst({
        where: { AND: [{ id }, { shipment: scope }] },
        include: { shipment: shipmentRef },
    });
    if (!found) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, package_constant_1.PackageMessages.NOT_FOUND);
    }
    return found;
};
// ===============================
// CREATE (one, or several identical packages)
// ===============================
const createPackages = async (payload, actor) => {
    const copies = payload.copies ?? 1;
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    return prisma_1.default.$transaction(async (tx) => {
        const shipment = await tx.shipment.findFirst({
            where: { AND: [{ id: payload.shipmentId }, scope] },
            select: {
                id: true,
                trackingNumber: true,
                status: true,
                recordStatus: true,
                currentBranchId: true,
            },
        });
        if (!shipment) {
            throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, package_constant_1.PackageMessages.SHIPMENT_NOT_FOUND);
        }
        assertPackagesEditable(shipment);
        const location = payload.locationId
            ? await assertLocation(tx, payload.locationId, shipment.currentBranchId)
            : null;
        // next barcode suffix: <tracking>-NN, continuing after the highest existing one
        const existing = await tx.package.findMany({
            where: { shipmentId: shipment.id },
            select: { packageNumber: true },
        });
        const highest = existing.reduce((max, item) => {
            const suffix = Number(item.packageNumber.split("-").pop());
            return Number.isInteger(suffix) ? Math.max(max, suffix) : max;
        }, 0);
        const created = [];
        for (let index = 1; index <= copies; index++) {
            const row = await tx.package.create({
                data: {
                    shipmentId: shipment.id,
                    packageNumber: `${shipment.trackingNumber}-${String(highest + index).padStart(2, "0")}`,
                    packageType: toNullable(payload.packageType),
                    quantity: payload.quantity ?? 1,
                    weight: payload.weight,
                    length: payload.length ?? null,
                    width: payload.width ?? null,
                    height: payload.height ?? null,
                    contentsDescription: toNullable(payload.contentsDescription),
                    locationId: location?.id ?? null,
                },
                include: listInclude,
            });
            created.push(row);
        }
        await (0, shipment_helpers_1.recalculateShipmentTotals)(tx, shipment.id);
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CREATE",
                entity: "Package",
                entityId: created[0].id,
                newData: {
                    shipmentId: shipment.id,
                    trackingNumber: shipment.trackingNumber,
                    firstPackage: created[0].packageNumber,
                    copies,
                    weight: payload.weight,
                },
            },
        });
        return created;
    });
};
// ===============================
// GET ALL (pagination pattern)
// ===============================
const getAllPackages = async (params, options, actor) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, shipmentId, status, locationId, branchId } = params;
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const conditions = [{ shipment: scope }];
    if (searchTerm) {
        const contains = { contains: searchTerm, mode: "insensitive" };
        conditions.push({
            OR: [
                { packageNumber: contains },
                { packageType: contains },
                { contentsDescription: contains },
                { shipment: { trackingNumber: contains } },
            ],
        });
    }
    conditions.push({
        ...(shipmentId && { shipmentId }),
        ...(status && { status }),
        ...(locationId && { locationId }),
        ...(branchId && { location: { branchId } }),
    });
    const where = { AND: conditions };
    const orderBy = sortBy && sortOrder && package_constant_1.PACKAGE_SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [data, total] = await Promise.all([
        prisma_1.default.package.findMany({
            where,
            skip,
            take: limit,
            orderBy,
            include: listInclude,
        }),
        prisma_1.default.package.count({ where }),
    ]);
    return {
        meta: { page, limit, total },
        data,
    };
};
// ===============================
// GET BY ID
// ===============================
const getPackageById = async (id, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const found = await prisma_1.default.package.findFirst({
        where: { AND: [{ id }, { shipment: scope }] },
        include: detailInclude,
    });
    if (!found) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, package_constant_1.PackageMessages.NOT_FOUND);
    }
    return found;
};
// ===============================
// LOOKUP (scan a package barcode)
// ===============================
const lookupPackage = async (code, actor) => {
    const scope = await (0, shipment_helpers_1.getActorScope)(actor);
    const found = await prisma_1.default.package.findFirst({
        where: {
            AND: [{ packageNumber: code.trim().toUpperCase() }, { shipment: scope }],
        },
        include: detailInclude,
    });
    if (!found) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, package_constant_1.PackageMessages.NOT_FOUND);
    }
    return found;
};
// ===============================
// UPDATE
// ===============================
const updatePackage = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessiblePackage(tx, id, actor);
        assertPackagesEditable(old.shipment);
        const data = {};
        for (const key of package_constant_1.PACKAGE_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            if (value === null) {
                data[key] = null;
            }
            else if (typeof value === "string") {
                data[key] = package_constant_1.PACKAGE_NULLABLE_FIELDS.includes(key)
                    ? toNullable(value)
                    : value.trim();
            }
            else {
                data[key] = value;
            }
        }
        const updated = await tx.package.update({
            where: { id },
            data: data,
            include: listInclude,
        });
        await (0, shipment_helpers_1.recalculateShipmentTotals)(tx, old.shipmentId);
        // Audit only the fields that were sent
        const oldData = {};
        for (const key of Object.keys(data)) {
            const value = old[key];
            oldData[key] = value instanceof client_1.Prisma.Decimal ? value.toString() : value;
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE",
                entity: "Package",
                entityId: id,
                oldData: JSON.parse(JSON.stringify(oldData)),
                newData: JSON.parse(JSON.stringify(data)),
            },
        });
        return updated;
    });
};
// ===============================
// MOVE (store in a location, or remove with null)
// ===============================
const movePackage = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessiblePackage(tx, id, actor);
        if (old.shipment.recordStatus === client_1.ShipmentRecordStatus.CANCELLED ||
            shipment_constant_1.TERMINAL_STATUSES.includes(old.shipment.status)) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, package_constant_1.PackageMessages.SHIPMENT_FINISHED);
        }
        const location = payload.locationId
            ? await assertLocation(tx, payload.locationId, old.shipment.currentBranchId)
            : null;
        const updated = await tx.package.update({
            where: { id },
            data: { locationId: location?.id ?? null },
            include: listInclude,
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "MOVE",
                entity: "Package",
                entityId: id,
                oldData: { locationId: old.locationId },
                newData: { locationId: location?.id ?? null },
            },
        });
        return updated;
    });
};
// ===============================
// EXCEPTION (damaged / missing / repacked; NORMAL = resolved)
// Adds a hidden note to the shipment history.
// ===============================
const recordPackageException = async (id, payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await findAccessiblePackage(tx, id, actor);
        if (old.shipment.recordStatus === client_1.ShipmentRecordStatus.CANCELLED) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, package_constant_1.PackageMessages.SHIPMENT_CANCELLED);
        }
        if (old.status === payload.type) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, package_constant_1.PackageMessages.SAME_STATUS);
        }
        const description = toNullable(payload.description);
        const resolved = payload.type === client_1.PackageStatus.NORMAL;
        await tx.packageException.create({
            data: {
                packageId: id,
                type: payload.type,
                description,
                reportedById: actor.id,
            },
        });
        const updated = await tx.package.update({
            where: { id },
            data: { status: payload.type },
            include: detailInclude,
        });
        // shows in the shipment's tracking history for staff only
        await tx.shipmentEvent.create({
            data: {
                shipmentId: old.shipmentId,
                status: old.shipment.status,
                branchId: old.shipment.currentBranchId,
                notes: `Package ${old.packageNumber} ${resolved ? "resolved" : `reported ${payload.type.toLowerCase()}`}${description ? `: ${description}` : ""}`,
                isPublic: false,
                createdById: actor.id,
            },
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: resolved ? "RESOLVE" : "EXCEPTION",
                entity: "Package",
                entityId: id,
                oldData: { status: old.status },
                newData: { status: payload.type },
                reason: description,
            },
        });
        return updated;
    });
};
// ===============================
// DELETE
// ===============================
const deletePackage = async (id, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const found = await findAccessiblePackage(tx, id, actor);
        assertPackagesEditable(found.shipment);
        // exceptions are removed with the package
        await tx.package.delete({ where: { id } });
        const remaining = await tx.package.count({
            where: { shipmentId: found.shipmentId },
        });
        if (remaining > 0) {
            await (0, shipment_helpers_1.recalculateShipmentTotals)(tx, found.shipmentId);
        }
        else {
            // no rows left: weight goes back to 0 and totals become hand-entered again
            await tx.shipment.update({
                where: { id: found.shipmentId },
                data: { totalWeight: 0 },
            });
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "DELETE",
                entity: "Package",
                entityId: id,
                oldData: {
                    packageNumber: found.packageNumber,
                    shipmentId: found.shipmentId,
                    weight: found.weight.toString(),
                },
            },
        });
        return { id, message: package_constant_1.PackageMessages.DELETED };
    });
};
exports.PackageServices = {
    createPackages,
    getAllPackages,
    getPackageById,
    lookupPackage,
    updatePackage,
    movePackage,
    recordPackageException,
    deletePackage,
};
