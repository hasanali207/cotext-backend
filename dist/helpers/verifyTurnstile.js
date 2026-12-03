"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyTurnstile = void 0;
const http_status_1 = __importDefault(require("http-status"));
const config_1 = __importDefault(require("../config"));
const ApiErrors_1 = __importDefault(require("../app/errors/ApiErrors"));
// Cloudflare Turnstile (bot check) for public forms.
// Uses TURNSTILE_SECRET_KEY from .env (config.turnstile). When it is not set (local
// development) the check is skipped. If the project already has a Turnstile helper, use that.
const verifyTurnstile = async (token, ip) => {
    const secret = config_1.default.turnstile;
    if (!secret)
        return;
    if (typeof token !== "string" || !token) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Please complete the security check");
    }
    const body = new URLSearchParams({ secret, response: token });
    if (ip)
        body.set("remoteip", ip);
    let ok = false;
    try {
        const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
            method: "POST",
            body,
        });
        const data = (await res.json());
        ok = data.success === true;
    }
    catch {
        ok = false;
    }
    if (!ok) {
        throw new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Security check failed. Please try again.");
    }
};
exports.verifyTurnstile = verifyTurnstile;
