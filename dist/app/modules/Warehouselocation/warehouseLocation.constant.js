"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WarehouseLocationMessages = exports.WAREHOUSE_LOCATION_NULLABLE_FIELDS = exports.WAREHOUSE_LOCATION_UPDATABLE_FIELDS = exports.WAREHOUSE_LOCATION_SORTABLE_FIELDS = exports.WAREHOUSE_LOCATION_FILTERABLE_FIELDS = void 0;
// Query params accepted by GET /warehouse-locations (besides pagination options)
exports.WAREHOUSE_LOCATION_FILTERABLE_FIELDS = [
    "searchTerm",
    "branchId",
    "isActive",
];
exports.WAREHOUSE_LOCATION_SORTABLE_FIELDS = [
    "createdAt",
    "updatedAt",
    "code",
];
// branchId is not updatable: packages are tied to the branch through the location
exports.WAREHOUSE_LOCATION_UPDATABLE_FIELDS = [
    "code",
    "description",
    "isActive",
];
// Optional text columns: empty string is stored as null
exports.WAREHOUSE_LOCATION_NULLABLE_FIELDS = [
    "description",
];
exports.WarehouseLocationMessages = {
    CREATED: "Warehouse location created successfully",
    RETRIEVED_ALL: "Warehouse locations retrieved successfully",
    RETRIEVED: "Warehouse location retrieved successfully",
    UPDATED: "Warehouse location updated successfully",
    DELETED: "Warehouse location deleted successfully",
    NOT_FOUND: "Warehouse location not found",
    BRANCH_NOT_FOUND: "Branch not found",
    BRANCH_INACTIVE: "Cannot add a location to an inactive branch",
    CODE_EXISTS: "This location code already exists in the selected branch",
    IN_USE: "This location still holds packages and cannot be deleted. Move the packages or deactivate the location instead.",
};
