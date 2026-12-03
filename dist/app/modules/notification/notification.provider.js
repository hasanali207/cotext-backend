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
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendThroughProvider = void 0;
const client_1 = require("@prisma/client");
const env = (key) => process.env[key]?.trim() || "";
const sendEmail = async (message) => {
    const host = env("SMTP_HOST");
    const from = env("SMTP_FROM") || env("SMTP_USER");
    if (!host || !from) {
        throw new Error("Email is not configured (set SMTP_HOST, SMTP_FROM, SMTP_USER and SMTP_PASS)");
    }
    let nodemailer;
    try {
        const moduleName = "nodemailer";
        const loaded = await Promise.resolve(`${moduleName}`).then(s => __importStar(require(s)));
        nodemailer = loaded.default ?? loaded;
    }
    catch {
        throw new Error("The nodemailer package is not installed (run: npm i nodemailer)");
    }
    const transporter = nodemailer.createTransport({
        host,
        port: Number(env("SMTP_PORT") || 587),
        secure: env("SMTP_SECURE") === "true",
        auth: env("SMTP_USER") ? { user: env("SMTP_USER"), pass: env("SMTP_PASS") } : undefined,
    });
    const info = await transporter.sendMail({
        from,
        to: message.recipient,
        subject: message.subject || "Shipment update",
        text: message.body,
    });
    return { providerRef: info?.messageId ?? null };
};
const postJson = async (urlKey, tokenKey, label, message) => {
    const url = env(urlKey);
    if (!url) {
        throw new Error(`${label} is not configured (set ${urlKey} and ${tokenKey})`);
    }
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...(env(tokenKey) ? { Authorization: `Bearer ${env(tokenKey)}` } : {}),
        },
        body: JSON.stringify({
            to: message.recipient,
            message: message.body,
            from: env("SMS_SENDER_ID") || undefined,
        }),
    });
    if (!response.ok) {
        throw new Error(`${label} provider answered ${response.status}`);
    }
    const data = await response.json().catch(() => null);
    return { providerRef: data?.id ?? data?.messageId ?? data?.sid ?? null };
};
const sendThroughProvider = async (message) => {
    switch (message.channel) {
        case client_1.NotificationChannel.EMAIL:
            return sendEmail(message);
        case client_1.NotificationChannel.SMS:
            return postJson("SMS_API_URL", "SMS_API_KEY", "SMS", message);
        case client_1.NotificationChannel.WHATSAPP:
            return postJson("WHATSAPP_API_URL", "WHATSAPP_API_KEY", "WhatsApp", message);
        default:
            throw new Error("Unsupported channel");
    }
};
exports.sendThroughProvider = sendThroughProvider;
