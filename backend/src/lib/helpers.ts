import { db } from "../prisma/db";

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function toISO(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  return new Date(String(v)).toISOString();
}

export async function getSettings() {
  const existing = await db.orm.public.PlatformSettings.where({
    id: "global",
  }).first();

  if (existing) return existing;

  return db.orm.public.PlatformSettings.create({
    id: "global",
    platformFeePercent: 5,
    currency: "NPR",
    payoutSchedule: "Weekly",
    supportEmail: "support@craftfund.com",
    maintenanceMode: false,
  });
}