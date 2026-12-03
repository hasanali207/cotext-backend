"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SAMPLE_VARIABLES = exports.findInvalidPlaceholders = exports.renderTemplate = exports.ALLOWED_PLACEHOLDERS = void 0;
// Placeholders that can be used inside a template: {{trackingNumber}}
exports.ALLOWED_PLACEHOLDERS = [
    "trackingNumber",
    "status",
    "senderName",
    "receiverName",
    "originCity",
    "destinationCity",
    "expectedDeliveryDate",
    "trackingUrl",
    "companyName",
];
const PLACEHOLDER_PATTERN = /{{\s*([A-Za-z0-9_]+)\s*}}/g;
// Replaces every {{name}} with its value (unknown or missing -> empty)
const renderTemplate = (text, variables) => text.replace(PLACEHOLDER_PATTERN, (_match, key) => {
    const value = variables[key];
    return value ?? "";
});
exports.renderTemplate = renderTemplate;
// Placeholders in the text that are not in the allowed list (typos)
const findInvalidPlaceholders = (text) => {
    const invalid = new Set();
    for (const match of text.matchAll(PLACEHOLDER_PATTERN)) {
        if (!exports.ALLOWED_PLACEHOLDERS.includes(match[1])) {
            invalid.add(match[1]);
        }
    }
    return [...invalid];
};
exports.findInvalidPlaceholders = findInvalidPlaceholders;
// Used by the template preview when no shipment is chosen
exports.SAMPLE_VARIABLES = {
    trackingNumber: "AIL-000123K7Q",
    status: "In transit",
    senderName: "Abdul Karim",
    receiverName: "Fatema Begum",
    originCity: "Dhaka",
    destinationCity: "Chattogram",
    expectedDeliveryDate: "20 Dec 2026",
    trackingUrl: "https://example.com/track?number=AIL-000123K7Q",
    companyName: "Always in Logistics",
};
