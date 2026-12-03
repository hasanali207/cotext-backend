"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordTrackingMiss = exports.trackingRateLimit = void 0;
const http_status_1 = __importDefault(require("http-status"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const publicTracking_constant_1 = require("./publicTracking.constant");
const hits = new Map();
const misses = new Map();
const WINDOW_MS = Number(process.env.TRACKING_RATE_WINDOW_SECONDS || 60) * 1000;
const MAX_HITS = Number(process.env.TRACKING_RATE_LIMIT || 30);
const MAX_MISSES = Number(process.env.TRACKING_MAX_NOT_FOUND || 10);
const MISS_WINDOW_MS = 10 * 60 * 1000;
// forget finished windows so the maps do not grow forever
setInterval(() => {
    const now = Date.now();
    for (const store of [hits, misses]) {
        for (const [key, entry] of store) {
            if (entry.resetAt <= now)
                store.delete(key);
        }
    }
}, 5 * 60 * 1000).unref();
const ipOf = (req) => req.ip || req.socket.remoteAddress || "unknown";
const bump = (store, key, windowMs) => {
    const now = Date.now();
    const current = store.get(key);
    if (!current || current.resetAt <= now) {
        const fresh = { count: 1, resetAt: now + windowMs };
        store.set(key, fresh);
        return fresh;
    }
    current.count += 1;
    return current;
};
const reject = (res, next, resetAt, message) => {
    const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
    res.setHeader("Retry-After", String(retryAfter));
    return next(new ApiErrors_1.default(http_status_1.default.TOO_MANY_REQUESTS, message));
};
const trackingRateLimit = (req, res, next) => {
    const ip = ipOf(req);
    const missed = misses.get(ip);
    if (missed && missed.resetAt > Date.now() && missed.count >= MAX_MISSES) {
        return reject(res, next, missed.resetAt, publicTracking_constant_1.PublicTrackingMessages.TOO_MANY_MISSES);
    }
    const entry = bump(hits, ip, WINDOW_MS);
    res.setHeader("X-RateLimit-Limit", String(MAX_HITS));
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, MAX_HITS - entry.count)));
    if (entry.count > MAX_HITS) {
        return reject(res, next, entry.resetAt, publicTracking_constant_1.PublicTrackingMessages.TOO_MANY_REQUESTS);
    }
    return next();
};
exports.trackingRateLimit = trackingRateLimit;
// called when a search finds nothing
const recordTrackingMiss = (req) => {
    bump(misses, ipOf(req), MISS_WINDOW_MS);
};
exports.recordTrackingMiss = recordTrackingMiss;
