"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.round2 = round2;
exports.toISO = toISO;
exports.getSettings = getSettings;
const db_1 = require("../prisma/db");
function round2(n) {
    return Math.round(n * 100) / 100;
}
function toISO(v) {
    if (v instanceof Date)
        return v.toISOString();
    return new Date(String(v)).toISOString();
}
async function getSettings() {
    const existing = await db_1.db.orm.public.PlatformSettings.where({
        id: "global",
    }).first();
    if (existing)
        return existing;
    return db_1.db.orm.public.PlatformSettings.create({
        id: "global",
        platformFeePercent: 5,
        currency: "NPR",
        payoutSchedule: "Weekly",
        supportEmail: "support@craftfund.com",
        maintenanceMode: false,
    });
}
