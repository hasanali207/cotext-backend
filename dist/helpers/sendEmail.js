"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.escapeHtml = exports.sendEmail = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
// SMTP settings come from .env:
//   SMTP_HOST, SMTP_PORT (587 or 465), SMTP_USER, SMTP_PASS, SMTP_FROM ("Company <no-reply@company.com>")
// Works with SendGrid, Mailgun, Amazon SES, Postmark, Google Workspace ... (any SMTP).
// If the project already has a mail helper (e.g. in the notification module), point this at it instead.
const port = Number(process.env.SMTP_PORT) || 587;
const transporter = nodemailer_1.default.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
});
const sendEmail = async (mail) => {
    if (!process.env.SMTP_HOST) {
        // local development without SMTP: print the email instead of failing
        console.warn(`[sendEmail] SMTP_HOST not set. Email to ${mail.to}:\n${mail.subject}\n${mail.text}`);
        return;
    }
    await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        ...mail,
    });
    console.log("[email] using", process.env.SMTP_HOST, process.env.SMTP_USER);
};
exports.sendEmail = sendEmail;
const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
exports.escapeHtml = escapeHtml;
