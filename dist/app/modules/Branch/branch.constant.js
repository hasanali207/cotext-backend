"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BranchMessages = exports.BRANCH_NULLABLE_FIELDS = exports.BRANCH_UPDATABLE_FIELDS = exports.BRANCH_SORTABLE_FIELDS = exports.BRANCH_SEARCHABLE_FIELDS = exports.BRANCH_FILTERABLE_FIELDS = void 0;
// Query params accepted by GET /branches (besides pagination options)
exports.BRANCH_FILTERABLE_FIELDS = [
    "searchTerm",
    "type",
    "country",
    "city",
    "isActive",
];
exports.BRANCH_SEARCHABLE_FIELDS = [
    "name",
    "code",
    "city",
    "country",
    "phone",
    "email",
    "contactPerson",
];
exports.BRANCH_SORTABLE_FIELDS = [
    "createdAt",
    "updatedAt",
    "name",
    "code",
    "city",
    "country",
    "type",
];
exports.BRANCH_UPDATABLE_FIELDS = [
    "code",
    "name",
    "type",
    "country",
    "city",
    "address",
    "phone",
    "email",
    "contactPerson",
    "isActive",
];
// Optional text columns: empty string is stored as null
exports.BRANCH_NULLABLE_FIELDS = [
    "address",
    "phone",
    "email",
    "contactPerson",
];
exports.BranchMessages = {
    CREATED: "Branch created successfully",
    RETRIEVED_ALL: "Branches retrieved successfully",
    RETRIEVED: "Branch retrieved successfully",
    UPDATED: "Branch updated successfully",
    DELETED: "Branch deleted successfully",
    NOT_FOUND: "Branch not found",
    CODE_EXISTS: "Branch code already exists",
    IN_USE: "This branch is already used by staff, shipments, transfers or locations and cannot be deleted. Deactivate it instead.",
};
