"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebsiteRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const multer_1 = __importDefault(require("multer"));
const http_status_1 = __importDefault(require("http-status"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const ApiErrors_1 = __importDefault(require("../../errors/ApiErrors"));
const website_constant_1 = require("./website.constant");
const website_controller_1 = require("./website.controller");
const website_validation_1 = require("./website.validation");
const router = express_1.default.Router();
const EDITORS = [client_1.UserRole.OWNER, client_1.UserRole.ADMIN];
// one image at a time, kept in memory until checked
const upload = (0, multer_1.default)({ storage: multer_1.default.memoryStorage(), limits: { fileSize: website_constant_1.MEDIA_MAX_BYTES, files: 1 } });
const singleImage = (req, res, next) => upload.single("file")(req, res, (error) => {
    if (error instanceof multer_1.default.MulterError && error.code === "LIMIT_FILE_SIZE") {
        return next(new ApiErrors_1.default(http_status_1.default.BAD_REQUEST, "Image must be 5 MB or smaller"));
    }
    return next(error);
});
// ---------- public: the website reads this ----------
router.get("/", (0, validateRequest_1.default)(website_validation_1.publicWebsiteSchema), website_controller_1.WebsiteControllers.getPublic);
// ---------- dashboard: owner and admin ----------
router.get("/admin", (0, auth_1.default)(...EDITORS), website_controller_1.WebsiteControllers.getAdmin);
router.patch("/settings", (0, auth_1.default)(...EDITORS), (0, validateRequest_1.default)(website_validation_1.updateSettingsSchema), website_controller_1.WebsiteControllers.updateSettings);
router.put("/sections/:key", (0, auth_1.default)(...EDITORS), (0, validateRequest_1.default)(website_validation_1.upsertSectionSchema), website_controller_1.WebsiteControllers.upsertSection);
router.delete("/sections/:key", (0, auth_1.default)(...EDITORS), (0, validateRequest_1.default)(website_validation_1.resetSectionSchema), website_controller_1.WebsiteControllers.resetSection);
router.get("/media", (0, auth_1.default)(...EDITORS), website_controller_1.WebsiteControllers.listMedia);
router.post("/media", (0, auth_1.default)(...EDITORS), singleImage, website_controller_1.WebsiteControllers.uploadMedia);
router.delete("/media/:id", (0, auth_1.default)(...EDITORS), (0, validateRequest_1.default)(website_validation_1.mediaIdSchema), website_controller_1.WebsiteControllers.deleteMedia);
exports.WebsiteRoutes = router;
