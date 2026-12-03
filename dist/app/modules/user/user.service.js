"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userService = void 0;
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const paginationHelper_1 = require("../../../helpers/paginationHelper");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const roles_1 = require("../rbac/roles");
const safeUserSelect = {
    id: true,
    name: true,
    email: true,
    phone: true,
    role: true,
    preferredLocale: true,
    isActive: true,
    emailVerifiedAt: true,
    branchId: true,
    branch: { select: { id: true, code: true, name: true } },
    customerProfile: { select: { id: true, customerNumber: true, name: true } },
    createdAt: true,
    updatedAt: true,
};
// Roles that are created from the Users page. Customers get their login through
// "Invite to portal" / website sign-up instead (POST /auth/invite-customer).
const STAFF_ROLES = roles_1.STAFF;
// Roles that work inside one branch and need branchId
const BRANCH_ROLES = roles_1.BRANCH_ROLES;
const assertStaffRole = (role) => {
    if (!STAFF_ROLES.includes(role)) {
        throw new ApiErrors_1.default(400, "Role must be OWNER, ADMIN, BRANCH_STAFF, DELIVERY_STAFF or ACCOUNTANT");
    }
    return role;
};
// Only an owner may create, change or switch off an owner
const assertCanManage = (actor, targetRole) => {
    if (targetRole === client_1.UserRole.OWNER && actor.role !== client_1.UserRole.OWNER) {
        throw new ApiErrors_1.default(403, "Only an owner can manage owner accounts");
    }
};
const resolveBranchId = async (role, branchId) => {
    const id = typeof branchId === "string" && branchId.trim() ? branchId.trim() : null;
    // owner / admin / accountant are not tied to a branch
    if (!BRANCH_ROLES.includes(role))
        return null;
    if (role === client_1.UserRole.BRANCH_STAFF && !id) {
        throw new ApiErrors_1.default(400, "Branch is required for branch staff");
    }
    if (!id)
        return null;
    const branch = await prisma_1.default.branch.findUnique({
        where: { id },
        select: { isActive: true },
    });
    if (!branch)
        throw new ApiErrors_1.default(404, "Branch not found");
    if (!branch.isActive)
        throw new ApiErrors_1.default(400, "This branch is inactive");
    return id;
};
const revokeSessions = (tx, userId) => tx.refreshToken.updateMany({
    where: { userId, isRevoked: false },
    data: { isRevoked: true },
});
const create = async (p, actor) => {
    if (!p.name?.trim() ||
        !p.email?.trim() ||
        !p.password ||
        String(p.password).length < 8 ||
        !p.role) {
        throw new ApiErrors_1.default(400, "Name, email, role and password (min 8 characters) are required");
    }
    const role = assertStaffRole(p.role);
    assertCanManage(actor, role);
    const branchId = await resolveBranchId(role, p.branchId);
    const email = String(p.email).trim().toLowerCase();
    const existingUser = await prisma_1.default.user.findUnique({
        where: { email },
        select: { id: true },
    });
    if (existingUser) {
        throw new ApiErrors_1.default(409, "A user with this email already exists");
    }
    const hashedPassword = await bcryptjs_1.default.hash(String(p.password), 12);
    return prisma_1.default.$transaction(async (tx) => {
        const user = await tx.user.create({
            data: {
                name: String(p.name).trim(),
                email,
                password: hashedPassword,
                phone: p.phone ? String(p.phone).trim() : null,
                role,
                branchId,
                preferredLocale: p.preferredLocale || "EN",
                // staff are created by the owner / admin, so no email check is needed
                emailVerifiedAt: new Date(),
            },
            select: safeUserSelect,
        });
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "CREATE",
                entity: "User",
                entityId: user.id,
                newData: {
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    branchId: user.branchId,
                },
            },
        });
        return user;
    });
};
const SEARCHABLE_FIELDS = ["name", "email", "phone"];
const SORTABLE_FIELDS = ["name", "email", "role", "createdAt", "updatedAt"];
const getAllUsers = async (params, options) => {
    const { limit, page, skip, sortBy, sortOrder } = paginationHelper_1.paginationHelper.calculatePagination(options);
    const { searchTerm, role, isActive, branchId } = params;
    const where = {
        ...(searchTerm && {
            OR: SEARCHABLE_FIELDS.map((field) => ({
                [field]: {
                    contains: searchTerm,
                    mode: "insensitive",
                },
            })),
        }),
        // customer logins only show up when asked for (?role=CUSTOMER)
        ...(role
            ? { role: role }
            : { role: { not: client_1.UserRole.CUSTOMER } }),
        ...(branchId && { branchId }),
        ...(isActive === "true" && { isActive: true }),
        ...(isActive === "false" && { isActive: false }),
    };
    const orderBy = sortBy && sortOrder && SORTABLE_FIELDS.includes(sortBy)
        ? { [sortBy]: sortOrder }
        : { createdAt: "desc" };
    const [result, total] = await Promise.all([
        prisma_1.default.user.findMany({
            where,
            skip,
            take: limit,
            orderBy,
            select: safeUserSelect,
        }),
        prisma_1.default.user.count({ where }),
    ]);
    return {
        meta: {
            page,
            limit,
            total,
        },
        data: result,
    };
};
const getById = async (id) => {
    const user = await prisma_1.default.user.findUnique({
        where: { id },
        select: safeUserSelect,
    });
    if (!user) {
        throw new ApiErrors_1.default(404, "User not found");
    }
    return user;
};
const update = async (id, p, actor) => {
    const oldUser = await prisma_1.default.user.findUnique({
        where: { id },
        select: safeUserSelect,
    });
    if (!oldUser) {
        throw new ApiErrors_1.default(404, "User not found");
    }
    assertCanManage(actor, oldUser.role);
    if (oldUser.role === client_1.UserRole.CUSTOMER &&
        p.role !== undefined &&
        p.role !== client_1.UserRole.CUSTOMER) {
        throw new ApiErrors_1.default(400, "A customer login cannot be turned into a staff account");
    }
    const data = {};
    if (p.name !== undefined) {
        if (typeof p.name !== "string" || !p.name.trim()) {
            throw new ApiErrors_1.default(400, "Name cannot be empty");
        }
        data.name = p.name.trim();
    }
    if (p.email !== undefined) {
        if (typeof p.email !== "string" || !p.email.trim()) {
            throw new ApiErrors_1.default(400, "Valid email is required");
        }
        const email = p.email.trim().toLowerCase();
        const existingUser = await prisma_1.default.user.findUnique({
            where: { email },
            select: { id: true },
        });
        if (existingUser && existingUser.id !== id) {
            throw new ApiErrors_1.default(409, "This email is already in use");
        }
        data.email = email;
    }
    if (p.phone !== undefined) {
        data.phone =
            typeof p.phone === "string" && p.phone.trim() ? p.phone.trim() : null;
    }
    let finalRole = oldUser.role;
    if (p.role !== undefined && p.role !== oldUser.role) {
        if (id === actor.id)
            throw new ApiErrors_1.default(400, "You cannot change your own role");
        finalRole = assertStaffRole(p.role);
        assertCanManage(actor, finalRole);
        data.role = finalRole;
    }
    // branch: required for branch staff, cleared for owner / admin
    if (finalRole !== client_1.UserRole.CUSTOMER &&
        (p.branchId !== undefined || data.role !== undefined)) {
        const branchId = await resolveBranchId(finalRole, p.branchId !== undefined ? p.branchId : oldUser.branchId);
        if (branchId !== oldUser.branchId)
            data.branchId = branchId;
    }
    if (p.preferredLocale !== undefined) {
        if (!["EN", "FR"].includes(p.preferredLocale)) {
            throw new ApiErrors_1.default(400, "Locale must be EN or FR");
        }
        data.preferredLocale = p.preferredLocale;
    }
    if (p.password !== undefined && p.password !== "") {
        if (typeof p.password !== "string" || p.password.length < 8) {
            throw new ApiErrors_1.default(400, "Password must contain at least 8 characters");
        }
        data.password = await bcryptjs_1.default.hash(p.password, 12);
    }
    if (Object.keys(data).length === 0) {
        throw new ApiErrors_1.default(400, "No valid fields provided for update");
    }
    return prisma_1.default.$transaction(async (tx) => {
        const updatedUser = await tx.user.update({
            where: { id },
            data,
            select: safeUserSelect,
        });
        // new password or new role: sign the user out everywhere
        if (data.password !== undefined || data.role !== undefined) {
            await revokeSessions(tx, id);
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE",
                entity: "User",
                entityId: id,
                oldData: {
                    name: oldUser.name,
                    email: oldUser.email,
                    phone: oldUser.phone,
                    role: oldUser.role,
                    branchId: oldUser.branchId,
                    preferredLocale: oldUser.preferredLocale,
                    isActive: oldUser.isActive,
                },
                newData: {
                    name: updatedUser.name,
                    email: updatedUser.email,
                    phone: updatedUser.phone,
                    role: updatedUser.role,
                    branchId: updatedUser.branchId,
                    preferredLocale: updatedUser.preferredLocale,
                    isActive: updatedUser.isActive,
                    passwordChanged: p.password !== undefined && p.password !== "",
                },
            },
        });
        return updatedUser;
    });
};
const setActive = async (id, isActive, actor) => {
    if (typeof isActive !== "boolean") {
        throw new ApiErrors_1.default(400, "isActive boolean required");
    }
    if (id === actor.id && !isActive) {
        throw new ApiErrors_1.default(400, "You cannot deactivate your own account");
    }
    const oldUser = await prisma_1.default.user.findUnique({
        where: { id },
        select: safeUserSelect,
    });
    if (!oldUser) {
        throw new ApiErrors_1.default(404, "User not found");
    }
    assertCanManage(actor, oldUser.role);
    if (oldUser.isActive === isActive) {
        return oldUser;
    }
    return prisma_1.default.$transaction(async (tx) => {
        const updatedUser = await tx.user.update({
            where: { id },
            data: { isActive },
            select: safeUserSelect,
        });
        // switched off: end every session right away
        if (!isActive)
            await revokeSessions(tx, id);
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE_STATUS",
                entity: "User",
                entityId: id,
                oldData: { isActive: oldUser.isActive },
                newData: { isActive },
            },
        });
        return updatedUser;
    });
};
const getMyProfile = async (userId) => {
    const user = await prisma_1.default.user.findUnique({
        where: { id: userId },
        select: safeUserSelect,
    });
    if (!user) {
        throw new ApiErrors_1.default(404, "User not found");
    }
    return user;
};
const updateMyProfile = async (userId, payload) => {
    const data = {};
    // Validate and update name
    if (payload.name !== undefined) {
        if (typeof payload.name !== "string" || !payload.name.trim()) {
            throw new ApiErrors_1.default(400, "Name cannot be empty");
        }
        data.name = payload.name.trim();
    }
    // Validate and update phone
    if (payload.phone !== undefined) {
        if (payload.phone !== null && typeof payload.phone !== "string") {
            throw new ApiErrors_1.default(400, "Invalid phone number");
        }
        data.phone =
            typeof payload.phone === "string" && payload.phone.trim()
                ? payload.phone.trim()
                : null;
    }
    // Validate and update preferred locale
    if (payload.preferredLocale !== undefined) {
        const locale = payload.preferredLocale;
        if (!Object.values(client_1.Locale).includes(locale)) {
            throw new ApiErrors_1.default(400, "Locale must be a valid locale");
        }
        data.preferredLocale = locale;
    }
    // Ensure at least one valid field is provided
    if (Object.keys(data).length === 0) {
        throw new ApiErrors_1.default(400, "No valid profile fields provided");
    }
    return prisma_1.default.$transaction(async (tx) => {
        // Find existing user
        const oldUser = await tx.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                phone: true,
                preferredLocale: true,
            },
        });
        if (!oldUser) {
            throw new ApiErrors_1.default(404, "User not found");
        }
        // Update user profile
        const updatedUser = await tx.user.update({
            where: { id: userId },
            data,
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                role: true,
                preferredLocale: true,
                isActive: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        // Create audit log
        await tx.auditLog.create({
            data: {
                userId,
                action: "UPDATE_PROFILE",
                entity: "User",
                entityId: userId,
                oldData: {
                    name: oldUser.name,
                    phone: oldUser.phone,
                    preferredLocale: oldUser.preferredLocale,
                },
                newData: {
                    name: updatedUser.name,
                    phone: updatedUser.phone,
                    preferredLocale: updatedUser.preferredLocale,
                },
            },
        });
        return updatedUser;
    });
};
const changeMyPassword = async (userId, payload) => {
    const { currentPassword, newPassword } = payload;
    if (!currentPassword || !newPassword) {
        throw new ApiErrors_1.default(400, "Current password and new password are required");
    }
    if (newPassword.length < 8) {
        throw new ApiErrors_1.default(400, "New password must contain at least 8 characters");
    }
    if (currentPassword === newPassword) {
        throw new ApiErrors_1.default(400, "New password must differ from the current password");
    }
    const user = await prisma_1.default.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            password: true,
            isActive: true,
        },
    });
    if (!user) {
        throw new ApiErrors_1.default(404, "User not found");
    }
    if (!user.isActive) {
        throw new ApiErrors_1.default(403, "Your account is inactive");
    }
    const isPasswordValid = await bcryptjs_1.default.compare(currentPassword, user.password);
    if (!isPasswordValid) {
        throw new ApiErrors_1.default(400, "Current password is incorrect");
    }
    const hashedPassword = await bcryptjs_1.default.hash(newPassword, 12);
    await prisma_1.default.$transaction(async (tx) => {
        await tx.user.update({
            where: { id: userId },
            data: { password: hashedPassword },
        });
        await revokeSessions(tx, userId);
        await tx.auditLog.create({
            data: {
                userId,
                action: "CHANGE_PASSWORD",
                entity: "User",
                entityId: userId,
            },
        });
    });
    return { message: "Password changed successfully" };
};
exports.userService = {
    create,
    getAllUsers,
    getById,
    update,
    setActive,
    getMyProfile,
    updateMyProfile,
    changeMyPassword,
};
