"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationMessages = exports.DEDUPE_WINDOW_HOURS = exports.EVENT_RECIPIENTS = exports.STATUS_TO_EVENT = exports.NOTIFICATION_SORTABLE_FIELDS = exports.NOTIFICATION_FILTERABLE_FIELDS = void 0;
const client_1 = require("@prisma/client");
// Query params accepted by GET /notifications (besides pagination options)
exports.NOTIFICATION_FILTERABLE_FIELDS = [
    "searchTerm",
    "shipmentId",
    "customerId",
    "event",
    "channel",
    "status",
    "from",
    "to",
];
exports.NOTIFICATION_SORTABLE_FIELDS = ["createdAt", "sentAt", "status", "event", "channel"];
// Which shipment status triggers which notification. Statuses that are not listed
// (received, processing, in transit, cancelled) never notify by themselves.
exports.STATUS_TO_EVENT = {
    [client_1.ShipmentStatus.BOOKED]: client_1.NotificationEvent.BOOKED,
    [client_1.ShipmentStatus.DISPATCHED]: client_1.NotificationEvent.DISPATCHED,
    [client_1.ShipmentStatus.ARRIVED_AT_DESTINATION]: client_1.NotificationEvent.ARRIVED,
    [client_1.ShipmentStatus.OUT_FOR_DELIVERY]: client_1.NotificationEvent.OUT_FOR_DELIVERY,
    [client_1.ShipmentStatus.DELIVERED]: client_1.NotificationEvent.DELIVERED,
    [client_1.ShipmentStatus.ON_HOLD]: client_1.NotificationEvent.EXCEPTION,
    [client_1.ShipmentStatus.DELAYED]: client_1.NotificationEvent.EXCEPTION,
    [client_1.ShipmentStatus.FAILED_DELIVERY]: client_1.NotificationEvent.EXCEPTION,
    [client_1.ShipmentStatus.DAMAGED]: client_1.NotificationEvent.EXCEPTION,
    [client_1.ShipmentStatus.LOST]: client_1.NotificationEvent.EXCEPTION,
    [client_1.ShipmentStatus.RETURNED]: client_1.NotificationEvent.EXCEPTION,
};
// Who receives each event
exports.EVENT_RECIPIENTS = {
    [client_1.NotificationEvent.BOOKED]: ["SENDER"],
    [client_1.NotificationEvent.DISPATCHED]: ["SENDER", "RECEIVER"],
    [client_1.NotificationEvent.ARRIVED]: ["RECEIVER"],
    [client_1.NotificationEvent.OUT_FOR_DELIVERY]: ["RECEIVER"],
    [client_1.NotificationEvent.DELIVERED]: ["SENDER", "RECEIVER"],
    [client_1.NotificationEvent.EXCEPTION]: ["SENDER"],
};
// The same message to the same person is not sent twice inside this window
exports.DEDUPE_WINDOW_HOURS = 24;
exports.NotificationMessages = {
    RETRIEVED_ALL: "Notifications retrieved successfully",
    RETRIEVED: "Notification retrieved successfully",
    SENT: "Notifications processed",
    RETRIED: "Notification retried",
    NOT_FOUND: "Notification not found",
    SHIPMENT_NOT_FOUND: "Shipment not found",
    SHIPMENT_DRAFT: "A draft shipment cannot be notified. Book it first",
    NO_TEMPLATE: "There is no active template for this event. Create or activate one in Notification Templates",
    NO_RECIPIENT: "None of the selected people has the contact detail the channels need",
    ONLY_FAILED_RETRY: "Only a failed notification can be retried",
};
