"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALL_BRANCHES = exports.BRANCH_ROLES = exports.SALES = exports.FINANCE = exports.OPERATIONS = exports.MANAGERS = exports.STAFF = exports.ALL_ROLES = void 0;
const client_1 = require("@prisma/client");
// =====================================================================
// ROLES — one place to see who may do what.
//
// OWNER          Company owner. Everything, incl. owner accounts and data purge.
// ADMIN          Manager. Everything except managing owner accounts.
// BRANCH_STAFF   Counter + warehouse agent. Books, scans, moves, delivers and
//                takes payments for the shipments of their own branch.
// DELIVERY_STAFF Driver. Only the deliveries assigned to them (+ scan).
// ACCOUNTANT     Finance. Charges, invoices, payments and reports for every
//                branch; may read shipments and customers but not change them.
// CUSTOMER       Portal login. Their own shipments, invoices and payments.
//
// The backend route `auth(...)` is what protects the data.
// The frontend file app/(WithdashBoardLayOut)/roleAccess.ts only hides pages
// and must follow this list.
// =====================================================================
exports.ALL_ROLES = [
    client_1.UserRole.OWNER,
    client_1.UserRole.ADMIN,
    client_1.UserRole.BRANCH_STAFF,
    client_1.UserRole.DELIVERY_STAFF,
    client_1.UserRole.ACCOUNTANT,
    client_1.UserRole.CUSTOMER,
];
/** Every login that works for the company (not customers). */
exports.STAFF = [
    client_1.UserRole.OWNER,
    client_1.UserRole.ADMIN,
    client_1.UserRole.BRANCH_STAFF,
    client_1.UserRole.DELIVERY_STAFF,
    client_1.UserRole.ACCOUNTANT,
];
/** Owner + admin: settings, users, website, deletes. */
exports.MANAGERS = [client_1.UserRole.OWNER, client_1.UserRole.ADMIN];
/** People who run day-to-day operations (book, scan, move, deliver). */
exports.OPERATIONS = [
    client_1.UserRole.OWNER,
    client_1.UserRole.ADMIN,
    client_1.UserRole.BRANCH_STAFF,
];
/** People who handle money: charges, invoices, payments. */
exports.FINANCE = [
    client_1.UserRole.OWNER,
    client_1.UserRole.ADMIN,
    client_1.UserRole.BRANCH_STAFF,
    client_1.UserRole.ACCOUNTANT,
];
/** Sales side: website quote requests (read + follow up). */
exports.SALES = [
    client_1.UserRole.OWNER,
    client_1.UserRole.ADMIN,
    client_1.UserRole.BRANCH_STAFF,
    client_1.UserRole.ACCOUNTANT,
];
/** Roles that work inside one branch and need a branchId. */
exports.BRANCH_ROLES = [
    client_1.UserRole.BRANCH_STAFF,
    client_1.UserRole.DELIVERY_STAFF,
];
/** Roles that see every branch (no branch filter on shipments). */
exports.ALL_BRANCHES = [
    client_1.UserRole.OWNER,
    client_1.UserRole.ADMIN,
    client_1.UserRole.ACCOUNTANT,
];
