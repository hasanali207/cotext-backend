"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TemplateMessages = exports.DEFAULT_TEMPLATES = exports.MAX_BODY_LENGTH = exports.TEMPLATE_NULLABLE_FIELDS = exports.TEMPLATE_UPDATABLE_FIELDS = exports.TEMPLATE_SEARCHABLE_FIELDS = exports.TEMPLATE_FILTERABLE_FIELDS = void 0;
const client_1 = require("@prisma/client");
// Query params accepted by GET /notification-templates
exports.TEMPLATE_FILTERABLE_FIELDS = ["searchTerm", "event", "channel", "isActive"];
exports.TEMPLATE_SEARCHABLE_FIELDS = ["subject", "body"];
// event and channel never change: delete the template and create another one
exports.TEMPLATE_UPDATABLE_FIELDS = ["subject", "body", "isActive"];
// Optional text columns: empty string is stored as null
exports.TEMPLATE_NULLABLE_FIELDS = ["subject"];
// Most characters in a message body (an SMS is cut by providers after a few segments)
exports.MAX_BODY_LENGTH = {
    [client_1.NotificationChannel.EMAIL]: 5000,
    [client_1.NotificationChannel.SMS]: 600,
    [client_1.NotificationChannel.WHATSAPP]: 1500,
};
// Created once, the first time the templates are opened (table empty).
// All start inactive: switch them on when a provider is configured.
exports.DEFAULT_TEMPLATES = [
    {
        event: client_1.NotificationEvent.BOOKED,
        subject: "Shipment {{trackingNumber}} booked",
        body: "Your shipment {{trackingNumber}} from {{originCity}} to {{destinationCity}} has been booked with {{companyName}}. Expected delivery: {{expectedDeliveryDate}}. Track it: {{trackingUrl}}",
    },
    {
        event: client_1.NotificationEvent.DISPATCHED,
        subject: "Shipment {{trackingNumber}} dispatched",
        body: "Shipment {{trackingNumber}} has been dispatched and is on its way to {{destinationCity}}. Track it: {{trackingUrl}}",
    },
    {
        event: client_1.NotificationEvent.ARRIVED,
        subject: "Shipment {{trackingNumber}} arrived",
        body: "Shipment {{trackingNumber}} has arrived in {{destinationCity}} and will be delivered soon. Track it: {{trackingUrl}}",
    },
    {
        event: client_1.NotificationEvent.OUT_FOR_DELIVERY,
        subject: "Shipment {{trackingNumber}} is out for delivery",
        body: "Shipment {{trackingNumber}} is out for delivery to {{receiverName}} today. Track it: {{trackingUrl}}",
    },
    {
        event: client_1.NotificationEvent.DELIVERED,
        subject: "Shipment {{trackingNumber}} delivered",
        body: "Shipment {{trackingNumber}} was delivered to {{receiverName}}. Thank you for choosing {{companyName}}.",
    },
    {
        event: client_1.NotificationEvent.EXCEPTION,
        subject: "Update on shipment {{trackingNumber}}",
        body: "There is an update on shipment {{trackingNumber}}: {{status}}. Please contact {{companyName}} for details. Track it: {{trackingUrl}}",
    },
];
exports.TemplateMessages = {
    CREATED: "Template created successfully",
    RETRIEVED_ALL: "Templates retrieved successfully",
    RETRIEVED: "Template retrieved successfully",
    PLACEHOLDERS: "Placeholders retrieved successfully",
    UPDATED: "Template updated successfully",
    DELETED: "Template deleted successfully",
    PREVIEW: "Template preview generated",
    TEST_SENT: "Test message processed",
    NOT_FOUND: "Template not found",
    SHIPMENT_NOT_FOUND: "Shipment not found",
    EXISTS: "A template for this event and channel already exists. Edit it instead",
    SUBJECT_REQUIRED: "An email template needs a subject",
    BAD_PLACEHOLDERS: "Unknown placeholders",
    BODY_TOO_LONG: "The message is too long for this channel",
    BAD_EMAIL: "Enter a valid email address",
    BAD_PHONE: "Enter a valid phone number with the country code, e.g. +8801700000000",
};
