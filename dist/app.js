"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const http_status_1 = __importDefault(require("http-status"));
const globalErrorHandler_1 = __importDefault(require("./app/middlewares/globalErrorHandler"));
const routes_1 = __importDefault(require("./app/routes"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
// অথবা specific origin allow
app.use((0, cors_1.default)({
    origin: [
        "https://logistics-solution-seven.vercel.app",
        "https:blocks.gilbricelogisticgrp.com",
        "http://localhost:3000",
        "http://192.168.0.103:3000",
        "https://bdapis.vercel.app",
    ],
    methods: ["GET", "POST", "PATCH", "DELETE"],
    credentials: true,
}));
// app.post(
//   "/api/v1/payment/webhook",
//   express.raw({ type: "application/json" }),
//   PaymentControllers.stripeWebhook,
// );
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, cookie_parser_1.default)());
// app.use(globalLimiter);
app.get("/", (req, res) => {
    res.send({
        Message: "Logistics Solutions..",
    });
});
app.use("/api/v1", routes_1.default);
app.use(globalErrorHandler_1.default);
app.use((req, res, next) => {
    res.status(http_status_1.default.NOT_FOUND).json({
        success: false,
        message: "Api Not Found",
        error: {
            path: req.originalUrl,
            message: "Your requested path is not found",
        },
    });
});
exports.default = app;
