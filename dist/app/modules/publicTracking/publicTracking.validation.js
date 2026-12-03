"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.trackShipmentSchema = void 0;
const zod_1 = require("zod");
// ===============================
// TRACK (params). A tracking number or a package barcode.
// ===============================
exports.trackShipmentSchema = zod_1.z.object({
    params: zod_1.z.object({
        number: zod_1.z
            .string({ error: "Tracking number is required" })
            .trim()
            .min(6, "Enter a valid tracking number")
            .max(40, "Enter a valid tracking number")
            .regex(/^[A-Za-z0-9-]+$/, "Enter a valid tracking number (letters, numbers and dashes)"),
    }),
});
