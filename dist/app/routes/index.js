"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const accountRequest_route_1 = require("../modules/accountRequest/accountRequest.route");
const auditLog_route_1 = require("../modules/auditLog/auditLog.route");
const auth_route_1 = require("../modules/Auth/auth.route");
const branch_route_1 = require("../modules/Branch/branch.route");
const charge_route_1 = require("../modules/charge/charge.route");
const companySetting_route_1 = require("../modules/companySetting/companySetting.route");
const customer_route_1 = require("../modules/customer/customer.route");
const delivery_route_1 = require("../modules/delivery/delivery.route");
const invoice_route_1 = require("../modules/invoice/invoice.route");
const notification_route_1 = require("../modules/notification/notification.route");
const notificationTemplate_route_1 = require("../modules/notificationTemplate/notificationTemplate.route");
const package_route_1 = require("../modules/package/package.route");
const payment_route_1 = require("../modules/payment/payment.route");
const publicTracking_route_1 = require("../modules/publicTracking/publicTracking.route");
const quoteRequest_route_1 = require("../modules/quoteRequest/quoteRequest.route");
const report_routes_1 = require("../modules/Report/report.routes");
const serviceType_route_1 = require("../modules/serviceType/serviceType.route");
const shipment_route_1 = require("../modules/shipment/shipment.route");
const shipmentEvent_route_1 = require("../modules/shipmentEvent/shipmentEvent.route");
const shipmentTransfer_route_1 = require("../modules/shipmentTransfer/shipmentTransfer.route");
const statusSetting_route_1 = require("../modules/statusSetting/statusSetting.route");
const user_route_1 = require("../modules/user/user.route");
const warehouseLocation_route_1 = require("../modules/Warehouselocation/warehouseLocation.route");
const website_route_1 = require("../modules/website/website.route");
const router = express_1.default.Router();
const moduleRoutes = [
    {
        path: "/auth",
        route: auth_route_1.AuthRoutes,
    },
    {
        path: "/user",
        route: user_route_1.userRoutes,
    },
    {
        path: "/branches",
        route: branch_route_1.BranchRoutes,
    },
    {
        path: "/warehouse-locations",
        route: warehouseLocation_route_1.WarehouseLocationRoutes,
    },
    {
        path: "/customers",
        route: customer_route_1.CustomerRoutes,
    },
    {
        path: "/service-types",
        route: serviceType_route_1.ServiceTypeRoutes,
    },
    {
        path: "/company-settings",
        route: companySetting_route_1.CompanySettingRoutes,
    },
    {
        path: "/status-settings",
        route: statusSetting_route_1.StatusSettingRoutes,
    },
    {
        path: "/shipments",
        route: shipment_route_1.ShipmentRoutes,
    },
    {
        path: "/packages",
        route: package_route_1.PackageRoutes,
    },
    {
        path: "/shipment-events",
        route: shipmentEvent_route_1.ShipmentEventRoutes,
    },
    {
        path: "/transfers",
        route: shipmentTransfer_route_1.ShipmentTransferRoutes,
    },
    {
        path: "/deliveries",
        route: delivery_route_1.DeliveryRoutes,
    },
    {
        path: "/charges",
        route: charge_route_1.ChargeRoutes,
    },
    {
        path: "/invoices",
        route: invoice_route_1.InvoiceRoutes,
    },
    {
        path: "/payments",
        route: payment_route_1.PaymentRoutes,
    },
    {
        path: "/notification-templates",
        route: notificationTemplate_route_1.NotificationTemplateRoutes,
    },
    {
        path: "/notifications",
        route: notification_route_1.NotificationRoutes,
    },
    {
        path: "/audit-logs",
        route: auditLog_route_1.AuditLogRoutes,
    },
    {
        path: "/tracking",
        route: publicTracking_route_1.PublicTrackingRoutes,
    },
    {
        path: "/reports",
        route: report_routes_1.ReportRoutes,
    },
    {
        path: "/account-requests",
        route: accountRequest_route_1.AccountRequestRoutes,
    },
    {
        path: "/website",
        route: website_route_1.WebsiteRoutes,
    },
    {
        path: "/account-requests",
        route: accountRequest_route_1.AccountRequestRoutes,
    },
    {
        path: "/quote-requests",
        route: quoteRequest_route_1.QuoteRequestRoutes,
    },
];
moduleRoutes.forEach((route) => router.use(route.path, route.route));
exports.default = router;
