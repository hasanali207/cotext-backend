"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.quoteRateLimit = void 0;
const http_status_1 = __importDefault(require("http-status"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const hits = new Map();
const WINDOW_MS = Number(process.env.QUOTE_RATE_WINDOW_MINUTES || 15) * 60 * 1000;
const MAX_HITS = Number(process.env.QUOTE_RATE_LIMIT || 5);
setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
        if (entry.resetAt <= now)
            hits.delete(key);
    }
}, 5 * 60 * 1000).unref();
const quoteRateLimit = (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const current = hits.get(ip);
    if (!current || current.resetAt <= now) {
        hits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
        return next();
    }
    current.count += 1;
    if (current.count > MAX_HITS) {
        const retryAfter = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
        res.setHeader("Retry-After", String(retryAfter));
        return next(new ApiErrors_1.default(http_status_1.default.TOO_MANY_REQUESTS, "Too many requests. Please wait a few minutes and try again."));
    }
    return next();
};
exports.quoteRateLimit = quoteRateLimit;
