import BigNumber from "bignumber.js";
import { db } from "../lib/prisma";

export type MembershipTierInput = {
  name?: string;
  description?: string | null;
  price?: number;
  billingInterval?: "MONTHLY";
  benefits?: string[];
  isActive?: boolean;
};

export async function createMembershipTier(
  userId: string,
  input: MembershipTierInput & {
    name: string;
    price: number;
    billingInterval: "MONTHLY";
    benefits: string[];
  }
) {
  const creator = await db.orm.public.CreatorProfile.where({ userId }).first();
  if (!creator) return { missingCreator: true as const };

  const duplicate = await db.orm.public.MembershipTier.where({
    creatorId: creator.id,
    name: input.name.trim(),
  }).first();
  if (duplicate) return { conflict: true as const };

  const tier = await db.orm.public.MembershipTier.create({
    creatorId: creator.id,
    name: input.name.trim(),
    description: input.description?.trim() || null,
    price: new BigNumber(input.price) as any,
    billingInterval: input.billingInterval ?? "MONTHLY",
    benefits: input.benefits.map((benefit) => benefit.trim()),
    isActive: true,
    updatedAt: new Date(),
  });
  return { tier };
}

export async function getPublicMembershipTiers(creatorId: string) {
  const creator = await db.orm.public.CreatorProfile.where({
    id: creatorId,
    status: "Verified",
  }).first();
  if (!creator) return { missingCreator: true as const };

  const tiers = await db.orm.public.MembershipTier.where({
    creatorId,
    isActive: true,
  }).all();
  return { tiers: [...tiers].sort((a: any, b: any) => a.name.localeCompare(b.name)) };
}

export async function getOwnMembershipTiers(userId: string) {
  const creator = await db.orm.public.CreatorProfile.where({ userId }).first();
  if (!creator) return { missingCreator: true as const };

  const tiers = await db.orm.public.MembershipTier.where({ creatorId: creator.id }).all();
  return { tiers: [...tiers].sort((a: any, b: any) => a.name.localeCompare(b.name)) };
}

export async function updateMembershipTier(
  userId: string,
  tierId: string,
  input: MembershipTierInput
) {
  const creator = await db.orm.public.CreatorProfile.where({ userId }).first();
  if (!creator) return { missingCreator: true as const };

  const tier = await db.orm.public.MembershipTier.where({
    id: tierId,
    creatorId: creator.id,
  }).first();
  if (!tier) return { missingTier: true as const };

  const name = input.name?.trim();
  if (name && name !== tier.name) {
    const duplicate = await db.orm.public.MembershipTier.where({
      creatorId: creator.id,
      name,
    }).first();
    if (duplicate) return { conflict: true as const };
  }

  const changes: Record<string, unknown> = { updatedAt: new Date() };
  if (input.name !== undefined) changes.name = name;
  if (input.description !== undefined) changes.description = input.description?.trim() || null;
  if (input.price !== undefined) changes.price = new BigNumber(input.price);
  if (input.billingInterval !== undefined) changes.billingInterval = input.billingInterval;
  if (input.benefits !== undefined) changes.benefits = input.benefits.map((benefit) => benefit.trim());
  if (input.isActive !== undefined) changes.isActive = input.isActive;

  await db.orm.public.MembershipTier.where({ id: tierId, creatorId: creator.id }).updateFirst(changes as any);
  return {
    tier: await db.orm.public.MembershipTier.where({ id: tierId, creatorId: creator.id }).first(),
  };
}

export async function deactivateMembershipTier(userId: string, tierId: string) {
  const creator = await db.orm.public.CreatorProfile.where({ userId }).first();
  if (!creator) return { missingCreator: true as const };

  const tier = await db.orm.public.MembershipTier.where({
    id: tierId,
    creatorId: creator.id,
  }).first();
  if (!tier) return { missingTier: true as const };

  const subscriptions = await db.orm.public.Subscription.where({ tierId }).all();
  const activeSubscriptionCount = subscriptions.filter((sub: any) => sub.status === "Active").length;

  await db.orm.public.MembershipTier.where({ id: tierId, creatorId: creator.id }).updateFirst({
    isActive: false,
    updatedAt: new Date(),
  });

  return {
    deactivated: true as const,
    activeSubscriptionCount,
    tier: await db.orm.public.MembershipTier.where({ id: tierId, creatorId: creator.id }).first(),
  };
}
