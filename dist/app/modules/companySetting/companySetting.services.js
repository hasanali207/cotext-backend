"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompanySettingServices = void 0;
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const companySetting_constant_1 = require("./companySetting.constant");
// "" / "   " -> null, otherwise trimmed string
const toNullable = (value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
};
// The row is created on first access, so there is always exactly one
const getOrCreate = () => prisma_1.default.companySetting.upsert({
    where: { id: companySetting_constant_1.COMPANY_SETTING_ID },
    update: {},
    create: { id: companySetting_constant_1.COMPANY_SETTING_ID, ...companySetting_constant_1.DEFAULT_COMPANY_SETTING },
});
// ===============================
// GET (staff)
// ===============================
const getCompanySetting = async () => getOrCreate();
// ===============================
// GET PUBLIC BRANDING (no login, safe fields only)
// ===============================
const getPublicCompanySetting = async () => {
    await getOrCreate();
    return prisma_1.default.companySetting.findUniqueOrThrow({
        where: { id: companySetting_constant_1.COMPANY_SETTING_ID },
        select: companySetting_constant_1.COMPANY_SETTING_PUBLIC_SELECT,
    });
};
// ===============================
// UPDATE
// Changing a prefix only affects numbers generated after the change.
// ===============================
const updateCompanySetting = async (payload, actor) => {
    return prisma_1.default.$transaction(async (tx) => {
        const old = await tx.companySetting.upsert({
            where: { id: companySetting_constant_1.COMPANY_SETTING_ID },
            update: {},
            create: { id: companySetting_constant_1.COMPANY_SETTING_ID, ...companySetting_constant_1.DEFAULT_COMPANY_SETTING },
        });
        const data = {};
        for (const key of companySetting_constant_1.COMPANY_SETTING_UPDATABLE_FIELDS) {
            const value = payload[key];
            if (value === undefined)
                continue;
            if (typeof value === "string") {
                if (companySetting_constant_1.COMPANY_SETTING_UPPERCASE_FIELDS.includes(key)) {
                    data[key] = value.trim().toUpperCase();
                }
                else if (key === "email") {
                    data[key] = toNullable(value)?.toLowerCase() ?? null;
                }
                else if (companySetting_constant_1.COMPANY_SETTING_NULLABLE_FIELDS.includes(key)) {
                    data[key] = toNullable(value);
                }
                else {
                    data[key] = value.trim();
                }
            }
            else {
                // numbers and null (clears retentionDays)
                data[key] = value;
            }
        }
        const updated = await tx.companySetting.update({
            where: { id: companySetting_constant_1.COMPANY_SETTING_ID },
            data: data,
        });
        // Audit only the fields that were sent
        const oldData = {};
        for (const key of Object.keys(data)) {
            oldData[key] = old[key];
        }
        await tx.auditLog.create({
            data: {
                userId: actor.id,
                action: "UPDATE",
                entity: "CompanySetting",
                entityId: companySetting_constant_1.COMPANY_SETTING_ID,
                oldData: oldData,
                newData: data,
            },
        });
        return updated;
    });
};
exports.CompanySettingServices = {
    getCompanySetting,
    getPublicCompanySetting,
    updateCompanySetting,
};
