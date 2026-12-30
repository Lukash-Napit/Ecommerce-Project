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

const STOCK = (n: number) => `/avatars/avatar-${n}.png`;

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Keep a chosen stock avatar; replace empty/external (ui-avatars, dicebear, http…) with a deterministic stock one. */
export function stockAvatar(url?: string | null, seed?: string): string {
  if (url && url.startsWith("/avatars/")) return url;
  const n = seed ? hash(seed) % 10 : Math.floor(Math.random() * 10);
  return STOCK(n + 1);
}

/** Rank tiers by price ascending → name→rank. Everyone = 0 (handled separately). */
export function tierRankByPrice(tiers: { name: string; price: unknown }[]): Map<string, number> {
  const sorted = [...tiers].sort((a, b) => Number(a.price) - Number(b.price));
  const m = new Map<string, number>();
  sorted.forEach((t, i) => m.set(t.name, i + 1));
  return m;
}