"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.accountRequestIdSchema = exports.rejectAccountRequestSchema = exports.approveAccountRequestSchema = exports.listAccountRequestsSchema = exports.createAccountRequestSchema = void 0;
const zod_1 = require("zod");
const accountRequest_constant_1 = require("./accountRequest.constant");
const text = (max) => zod_1.z.string().trim().min(1, "Required").max(max);
exports.createAccountRequestSchema = zod_1.z.object({
    body: zod_1.z.object({
        businessName: text(150),
        contactName: text(100),
        email: zod_1.z
            .string()
            .trim()
            .toLowerCase()
            .email("Enter a valid email address")
            .max(150),
        // International numbers: + and 8 to 15 digits (spaces, dots, dashes allowed)
        phone: zod_1.z
            .string()
            .trim()
            .refine((value) => /^\+?\d{8,15}$/.test(value.replace(/[\s().-]/g, "")), "Enter a valid phone number"),
        street: text(200),
        city: text(100),
        // region / province (e.g. Littoral) and postal code are optional outside the US
        state: zod_1.z.string().trim().max(100).optional().default(""),
        zip: zod_1.z.string().trim().max(20).optional().default(""),
        country: zod_1.z.string().trim().max(100).optional(),
        monthlyVolume: zod_1.z.enum(accountRequest_constant_1.MONTHLY_VOLUMES).optional(),
        notes: zod_1.z.string().trim().max(1000).optional(),
        turnstileToken: zod_1.z.string().optional(),
    }),
});
exports.listAccountRequestsSchema = zod_1.z.object({
    query: zod_1.z.object({
        status: zod_1.z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
        searchTerm: zod_1.z.string().trim().max(100).optional(),
        page: zod_1.z.string().regex(/^\d+$/).optional(),
        limit: zod_1.z.string().regex(/^\d+$/).optional(),
    }),
});
exports.approveAccountRequestSchema = zod_1.z.object({
    params: zod_1.z.object({ id: zod_1.z.string().min(1) }),
    body: zod_1.z
        .object({
        // link to this existing customer instead of creating one
        customerId: zod_1.z.string().min(1).optional(),
    })
        .optional(),
});
exports.rejectAccountRequestSchema = zod_1.z.object({
    params: zod_1.z.object({ id: zod_1.z.string().min(1) }),
    body: zod_1.z.object({
        reason: zod_1.z.string().trim().max(500).optional(),
        // email the applicant a polite "not approved" message
        notify: zod_1.z.boolean().optional(),
    }),
});
exports.accountRequestIdSchema = zod_1.z.object({
    params: zod_1.z.object({ id: zod_1.z.string().min(1) }),
});
