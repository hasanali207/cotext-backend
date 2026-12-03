"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthServices = void 0;
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcrypt"));
const crypto_1 = __importDefault(require("crypto"));
const http_status_1 = __importDefault(require("http-status"));
const ua_parser_js_1 = require("ua-parser-js");
const config_1 = __importDefault(require("../../../config"));
const jwtHelpers_1 = require("../../../helpers/jwtHelpers");
const sendEmail_1 = require("../../../helpers/sendEmail");
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
// ===============================
// CONSTANTS & TYPES
// ===============================
const MAX_DEVICES = 3;
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // keep in sync with config.jwt.refresh_token_expires_in
const MIN_PASSWORD_LENGTH = 8;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // password reset link: 1 hour
const INVITE_TOKEN_TTL_MS = 72 * 60 * 60 * 1000; // customer portal invite: 3 days
const FRONTEND_URL = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
// Same answer whether or not the email exists (no account enumeration)
const GENERIC_RESET_MESSAGE = "If an account exists for this email, we have sent a password reset link.";
const GENERIC_SIGNUP_MESSAGE = "If we have shipments under this email, we have sent you a link to set up your account. " +
    "No email? Ask our team to send you an invite.";
const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
// Used to keep response time similar when the email doesn't exist
// (prevents user enumeration through timing).
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", SALT_ROUNDS);
// ===============================
// HELPERS
// ===============================
const hashToken = (token) => crypto_1.default.createHash("sha256").update(token).digest("hex");
const toSafeUser = (user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    preferredLocale: user.preferredLocale,
});
const getDeviceInfo = (req) => {
    const rawUserAgent = String(req?.headers?.["user-agent"] || "");
    const parser = new ua_parser_js_1.UAParser(rawUserAgent);
    const result = parser.getResult();
    const browser = [
        result.browser.name || "Unknown Browser",
        result.browser.version,
    ]
        .filter(Boolean)
        .join(" ");
    const os = [result.os.name || "Unknown OS", result.os.version]
        .filter(Boolean)
        .join(" ");
    const deviceType = result.device.type || "Desktop";
    return {
        rawUserAgent,
        deviceInfo: `${browser} on ${os} (${deviceType})`,
    };
};
const generateTokens = (user) => {
    const payload = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
    };
    const accessToken = jwtHelpers_1.jwtHelpers.generateToken(payload, config_1.default.jwt.jwt_secret, config_1.default.jwt.expires_in);
    const refreshToken = jwtHelpers_1.jwtHelpers.generateToken({ ...payload, jti: crypto_1.default.randomUUID() }, config_1.default.jwt.refresh_token_secret, config_1.default.jwt.refresh_token_expires_in);
    return { accessToken, refreshToken };
};
// Keeps at most MAX_DEVICES active sessions: revokes the oldest ones
// so that there is room for exactly one new session.
const enforceDeviceLimit = async (tx, userId) => {
    const active = await tx.refreshToken.findMany({
        where: { userId, isRevoked: false, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "asc" },
        select: { id: true },
    });
    const excess = active.length - (MAX_DEVICES - 1);
    if (excess > 0) {
        await tx.refreshToken.updateMany({
            where: { id: { in: active.slice(0, excess).map((s) => s.id) } },
            data: { isRevoked: true },
        });
    }
};
const saveRefreshToken = (tx, userId, refreshToken, req) => {
    const { rawUserAgent, deviceInfo } = getDeviceInfo(req);
    return tx.refreshToken.create({
        data: {
            userId,
            tokenHash: hashToken(refreshToken),
            ipAddress: req?.ip || null,
            userAgent: rawUserAgent || null,
            deviceInfo,
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
        },
    });
};
// ===============================
// LOGIN
// ===============================
const loginUser = async (payload, req) => {
    const email = String(payload.email || "")
        .trim()
        .toLowerCase();
    const password = String(payload.password || "");
    if (!email || !password) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Email and password are required");
    }
    const user = await prisma_1.default.user.findUnique({ where: { email } });
    // Always run bcrypt so response time doesn't reveal if the email exists.
    const isCorrectPassword = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
    if (!user || !isCorrectPassword) {
        throw new ApiErrors_1.default(http_status_1.default.UNAUTHORIZED, "Invalid email or password");
    }
    if (!user.isActive) {
        throw new ApiErrors_1.default(http_status_1.default.FORBIDDEN, "Your account is deactivated");
    }
    const { accessToken, refreshToken } = generateTokens(user);
    await prisma_1.default.$transaction(async (tx) => {
        await enforceDeviceLimit(tx, user.id);
        await saveRefreshToken(tx, user.id, refreshToken, req);
    });
    return {
        accessToken,
        refreshToken,
        user: toSafeUser(user),
    };
};
// ===============================
// REFRESH TOKEN (with rotation + reuse detection)
// ===============================
const refreshToken = async (token, req) => {
    if (!token) {
        throw new ApiErrors_1.default(http_status_1.default.UNAUTHORIZED, "You are not authorized");
    }
    try {
        jwtHelpers_1.jwtHelpers.verifyToken(token, config_1.default.jwt.refresh_token_secret);
    }
    catch {
        throw new ApiErrors_1.default(http_status_1.default.UNAUTHORIZED, "You are not authorized");
    }
    const tokenHash = hashToken(token);
    const existingToken = await prisma_1.default.refreshToken.findUnique({
        where: { tokenHash },
    });
    if (!existingToken) {
        throw new ApiErrors_1.default(http_status_1.default.UNAUTHORIZED, "Refresh token not found");
    }
    // A revoked token being used again => possible theft. Kill all sessions.
    if (existingToken.isRevoked) {
        await prisma_1.default.refreshToken.updateMany({
            where: { userId: existingToken.userId, isRevoked: false },
            data: { isRevoked: true },
        });
        throw new ApiErrors_1.default(http_status_1.default.UNAUTHORIZED, "Refresh token revoked");
    }
    if (existingToken.expiresAt < new Date()) {
        throw new ApiErrors_1.default(http_status_1.default.UNAUTHORIZED, "Refresh token expired");
    }
    const user = await prisma_1.default.user.findUnique({
        where: { id: existingToken.userId },
    });
    if (!user || !user.isActive) {
        throw new ApiErrors_1.default(http_status_1.default.UNAUTHORIZED, "User not found or inactive");
    }
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user);
    await prisma_1.default.$transaction(async (tx) => {
        // updateMany + isRevoked:false guard prevents two parallel requests
        // from rotating the same token twice.
        const revoked = await tx.refreshToken.updateMany({
            where: { id: existingToken.id, isRevoked: false },
            data: { isRevoked: true },
        });
        if (revoked.count === 0) {
            throw new ApiErrors_1.default(http_status_1.default.UNAUTHORIZED, "Refresh token revoked");
        }
        await saveRefreshToken(tx, user.id, newRefreshToken, req);
    });
    return {
        accessToken,
        refreshToken: newRefreshToken,
        user: toSafeUser(user),
    };
};
// ===============================
// CHANGE PASSWORD
// ===============================
const changePassword = async (user, payload) => {
    const { currentPassword, newPassword } = payload;
    if (!currentPassword || !newPassword) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Current password and new password are required");
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, `New password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
    }
    if (currentPassword === newPassword) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "New password must be different from current password");
    }
    const existingUser = await prisma_1.default.user.findUnique({ where: { id: user.id } });
    if (!existingUser) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, "User not found");
    }
    const isPasswordMatched = await bcrypt.compare(currentPassword, existingUser.password);
    if (!isPasswordMatched) {
        throw new ApiErrors_1.default(http_status_1.default.UNAUTHORIZED, "Current password is incorrect");
    }
    const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await prisma_1.default.$transaction([
        prisma_1.default.user.update({
            where: { id: user.id },
            data: { password: hashedPassword },
        }),
        // Password changed => sign out every device; user must log in again.
        prisma_1.default.refreshToken.updateMany({
            where: { userId: user.id, isRevoked: false },
            data: { isRevoked: true },
        }),
    ]);
    return null;
};
// ===============================
// LOGOUT
// ===============================
const logout = async (token) => {
    if (token) {
        await prisma_1.default.refreshToken.updateMany({
            where: { tokenHash: hashToken(token) },
            data: { isRevoked: true },
        });
    }
    return { message: "Logout successful" };
};
// ===============================
// LOGOUT ALL DEVICES
// ===============================
const logoutFromAllDevices = async (userId) => {
    await prisma_1.default.refreshToken.updateMany({
        where: { userId, isRevoked: false },
        data: { isRevoked: true },
    });
    return { message: "Logged out from all devices" };
};
// ===============================
// GET MY DEVICES
// ===============================
const getMyDevices = async (userId) => {
    return prisma_1.default.refreshToken.findMany({
        where: {
            userId,
            isRevoked: false,
            expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
        select: {
            id: true,
            ipAddress: true,
            userAgent: true,
            deviceInfo: true,
            createdAt: true,
            expiresAt: true,
        },
    });
};
// ===============================
// REMOVE DEVICE
// ===============================
const removeDevice = async (sessionId, userId) => {
    const result = await prisma_1.default.refreshToken.updateMany({
        where: { id: sessionId, userId, isRevoked: false },
        data: { isRevoked: true },
    });
    if (result.count === 0) {
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, "Session not found");
    }
    return { message: "Device removed successfully" };
};
// ===============================
// PASSWORD LINKS (reset + customer invite)
// Both use the PasswordResetToken table and the same /reset-password page.
// ===============================
const companyName = async () => {
    const setting = await prisma_1.default.companySetting.findUnique({
        where: { id: "default" },
        select: { companyName: true },
    });
    return setting?.companyName || "Our company";
};
// New single-use link; any older unused link of the user stops working
const issuePasswordToken = async (userId, ttlMs) => {
    const token = crypto_1.default.randomBytes(32).toString("hex");
    await prisma_1.default.$transaction([
        prisma_1.default.passwordResetToken.updateMany({
            where: { userId, usedAt: null },
            data: { usedAt: new Date() },
        }),
        prisma_1.default.passwordResetToken.create({
            data: {
                userId,
                tokenHash: hashToken(token),
                expiresAt: new Date(Date.now() + ttlMs),
            },
        }),
    ]);
    return token;
};
const sendResetEmail = async (user) => {
    const token = await issuePasswordToken(user.id, RESET_TOKEN_TTL_MS);
    const link = `${FRONTEND_URL}/reset-password?token=${token}`;
    const company = await companyName();
    await (0, sendEmail_1.sendEmail)({
        to: user.email,
        subject: `Reset your ${company} password`,
        text: `Hi ${user.name},\n\nUse this link to set a new password (valid for 1 hour):\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
        html: `<p>Hi ${(0, sendEmail_1.escapeHtml)(user.name)},</p>
<p>Use the button below to set a new password. The link is valid for 1 hour.</p>
<p><a href="${link}" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#fff;border-radius:6px;text-decoration:none">Reset password</a></p>
<p style="color:#64748b;font-size:13px">If you did not ask for this, you can ignore this email.</p>`,
    });
};
const sendInviteEmail = async (user) => {
    const token = await issuePasswordToken(user.id, INVITE_TOKEN_TTL_MS);
    const link = `${FRONTEND_URL}/reset-password?token=${token}&invite=1`;
    const company = await companyName();
    await (0, sendEmail_1.sendEmail)({
        to: user.email,
        subject: `Your ${company} customer account`,
        text: `Hi ${user.name},\n\nYou can now track your shipments, invoices and payments online.\nSet your password here (valid for 3 days):\n${link}\n\nThen sign in at ${FRONTEND_URL}/login with ${user.email}.`,
        html: `<p>Hi ${(0, sendEmail_1.escapeHtml)(user.name)},</p>
<p>You can now track your shipments, invoices and payments with ${(0, sendEmail_1.escapeHtml)(company)} online.</p>
<p><a href="${link}" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#fff;border-radius:6px;text-decoration:none">Set your password</a></p>
<p>The link is valid for 3 days. After that, sign in at <a href="${FRONTEND_URL}/login">${FRONTEND_URL}/login</a> with ${(0, sendEmail_1.escapeHtml)(user.email)}.</p>`,
    });
};
// ===============================
// FORGOT PASSWORD
// ===============================
const forgotPassword = async (payload) => {
    const email = String(payload?.email || "").trim().toLowerCase();
    if (!email)
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Email is required");
    const user = await prisma_1.default.user.findUnique({ where: { email } });
    if (user?.isActive) {
        try {
            await sendResetEmail(user);
        }
        catch (error) {
            console.error("[forgotPassword] could not send email", error);
        }
    }
    return { message: GENERIC_RESET_MESSAGE };
};
// ===============================
// RESET PASSWORD (also finishes a customer invite)
// ===============================
const resetPassword = async (payload) => {
    const token = String(payload?.token || "");
    const newPassword = String(payload?.newPassword || "");
    if (!token)
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "The link is invalid");
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
    }
    const record = await prisma_1.default.passwordResetToken.findUnique({
        where: { tokenHash: hashToken(token) },
        include: { user: true },
    });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "This link is invalid or has expired. Please ask for a new one.");
    }
    if (!record.user.isActive) {
        throw new ApiErrors_1.default(http_status_1.default.FORBIDDEN, "Your account is deactivated");
    }
    const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await prisma_1.default.$transaction(async (tx) => {
        // the usedAt guard stops the same link working twice in parallel
        const used = await tx.passwordResetToken.updateMany({
            where: { id: record.id, usedAt: null },
            data: { usedAt: new Date() },
        });
        if (used.count === 0) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "This link has already been used");
        }
        await tx.user.update({
            where: { id: record.userId },
            data: {
                password: hashedPassword,
                // opening the emailed link proves the email belongs to them
                emailVerifiedAt: record.user.emailVerifiedAt ?? new Date(),
            },
        });
        await tx.refreshToken.updateMany({
            where: { userId: record.userId, isRevoked: false },
            data: { isRevoked: true },
        });
    });
    return null;
};
// ===============================
// CUSTOMER PORTAL INVITE
// Creates (or reuses) the CUSTOMER login of a customer record and emails the set-password link.
// Used by staff ("Invite to portal") and by the website sign-up below.
// ===============================
const inviteCustomer = async (customerId, actorId) => {
    const customer = await prisma_1.default.customer.findUnique({
        where: { id: customerId },
        include: { user: true },
    });
    if (!customer)
        throw new ApiErrors_1.default(http_status_1.default.NOT_FOUND, "Customer not found");
    if (!customer.isActive)
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "This customer is inactive");
    const email = customer.email?.trim().toLowerCase();
    if (!email) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Add an email address to the customer before inviting them");
    }
    let user = customer.user;
    if (user) {
        if (user.role !== client_1.UserRole.CUSTOMER) {
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, "This customer is linked to a staff login");
        }
        if (!user.isActive) {
            throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "This customer's login is deactivated. Activate it from Users first.");
        }
        // already set up: send a reset link instead of a new invite
        if (user.emailVerifiedAt) {
            await sendResetEmail(user);
            return { customerId, userId: user.id, email: user.email, status: "ACTIVE" };
        }
        // not set up yet: keep the login email in step with the customer record
        if (user.email !== email) {
            const taken = await prisma_1.default.user.findUnique({ where: { email }, select: { id: true } });
            if (taken && taken.id !== user.id) {
                throw new ApiErrors_1.default(http_status_1.default.CONFLICT, "Another login already uses this email address");
            }
            user = await prisma_1.default.user.update({ where: { id: user.id }, data: { email, name: customer.name } });
        }
    }
    else {
        const taken = await prisma_1.default.user.findUnique({ where: { email }, select: { id: true } });
        if (taken)
            throw new ApiErrors_1.default(http_status_1.default.CONFLICT, "Another login already uses this email address");
        // unusable random password until they set their own from the email
        const placeholder = await bcrypt.hash(crypto_1.default.randomBytes(32).toString("hex"), SALT_ROUNDS);
        user = await prisma_1.default.$transaction(async (tx) => {
            const created = await tx.user.create({
                data: {
                    name: customer.name,
                    email,
                    phone: customer.phone,
                    password: placeholder,
                    role: client_1.UserRole.CUSTOMER,
                },
            });
            // userId is unique: if two invites race, the second one fails here
            await tx.customer.update({ where: { id: customer.id }, data: { userId: created.id } });
            if (actorId) {
                await tx.auditLog.create({
                    data: {
                        userId: actorId,
                        action: "INVITE_CUSTOMER",
                        entity: "Customer",
                        entityId: customer.id,
                        newData: { userId: created.id, email },
                    },
                });
            }
            return created;
        });
    }
    await sendInviteEmail(user);
    return { customerId, userId: user.id, email: user.email, status: "INVITED" };
};
// ===============================
// CUSTOMER SIGN-UP (website /register)
// Only for people who are already customers: the email must be on exactly one customer record.
// Always answers the same way, whether or not anything was sent.
// ===============================
const customerSignup = async (payload) => {
    const email = String(payload?.email || "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Please enter a valid email address");
    }
    const matches = await prisma_1.default.customer.findMany({
        where: { email: { equals: email, mode: "insensitive" }, isActive: true },
        select: { id: true },
        take: 2,
    });
    if (matches.length === 1) {
        try {
            await inviteCustomer(matches[0].id);
        }
        catch (error) {
            // e.g. the email belongs to a staff login: say nothing, staff can sort it out
            console.warn("[customerSignup] no invite sent", error.message);
        }
    }
    return { message: GENERIC_SIGNUP_MESSAGE };
};
// ===============================
// EXPORT
// ===============================
exports.AuthServices = {
    loginUser,
    refreshToken,
    changePassword,
    logout,
    logoutFromAllDevices,
    getMyDevices,
    removeDevice,
    forgotPassword,
    resetPassword,
    inviteCustomer,
    customerSignup,
};
