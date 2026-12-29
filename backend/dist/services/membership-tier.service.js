"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMembershipTier = createMembershipTier;
exports.getPublicMembershipTiers = getPublicMembershipTiers;
exports.getOwnMembershipTiers = getOwnMembershipTiers;
exports.updateMembershipTier = updateMembershipTier;
exports.deactivateMembershipTier = deactivateMembershipTier;
const bignumber_js_1 = __importDefault(require("bignumber.js"));
const prisma_1 = require("../lib/prisma");
async function createMembershipTier(userId, input) {
    const creator = await prisma_1.db.orm.public.CreatorProfile.where({ userId }).first();
    if (!creator)
        return { missingCreator: true };
    const duplicate = await prisma_1.db.orm.public.MembershipTier.where({
        creatorId: creator.id,
        name: input.name.trim(),
    }).first();
    if (duplicate)
        return { conflict: true };
    const tier = await prisma_1.db.orm.public.MembershipTier.create({
        creatorId: creator.id,
        name: input.name.trim(),
        description: input.description?.trim() || null,
        price: new bignumber_js_1.default(input.price),
        billingInterval: input.billingInterval ?? "MONTHLY",
        benefits: input.benefits.map((benefit) => benefit.trim()),
        isActive: true,
        updatedAt: new Date(),
    });
    return { tier };
}
async function getPublicMembershipTiers(creatorId) {
    const creator = await prisma_1.db.orm.public.CreatorProfile.where({
        id: creatorId,
        status: "Verified",
    }).first();
    if (!creator)
        return { missingCreator: true };
    const tiers = await prisma_1.db.orm.public.MembershipTier.where({
        creatorId,
        isActive: true,
    }).all();
    return { tiers: [...tiers].sort((a, b) => a.name.localeCompare(b.name)) };
}
async function getOwnMembershipTiers(userId) {
    const creator = await prisma_1.db.orm.public.CreatorProfile.where({ userId }).first();
    if (!creator)
        return { missingCreator: true };
    const tiers = await prisma_1.db.orm.public.MembershipTier.where({ creatorId: creator.id }).all();
    return { tiers: [...tiers].sort((a, b) => a.name.localeCompare(b.name)) };
}
async function updateMembershipTier(userId, tierId, input) {
    const creator = await prisma_1.db.orm.public.CreatorProfile.where({ userId }).first();
    if (!creator)
        return { missingCreator: true };
    const tier = await prisma_1.db.orm.public.MembershipTier.where({
        id: tierId,
        creatorId: creator.id,
    }).first();
    if (!tier)
        return { missingTier: true };
    const name = input.name?.trim();
    if (name && name !== tier.name) {
        const duplicate = await prisma_1.db.orm.public.MembershipTier.where({
            creatorId: creator.id,
            name,
        }).first();
        if (duplicate)
            return { conflict: true };
    }
    const changes = { updatedAt: new Date() };
    if (input.name !== undefined)
        changes.name = name;
    if (input.description !== undefined)
        changes.description = input.description?.trim() || null;
    if (input.price !== undefined)
        changes.price = new bignumber_js_1.default(input.price);
    if (input.billingInterval !== undefined)
        changes.billingInterval = input.billingInterval;
    if (input.benefits !== undefined)
        changes.benefits = input.benefits.map((benefit) => benefit.trim());
    if (input.isActive !== undefined)
        changes.isActive = input.isActive;
    await prisma_1.db.orm.public.MembershipTier.where({ id: tierId, creatorId: creator.id }).updateFirst(changes);
    return {
        tier: await prisma_1.db.orm.public.MembershipTier.where({ id: tierId, creatorId: creator.id }).first(),
    };
}
async function deactivateMembershipTier(userId, tierId) {
    const creator = await prisma_1.db.orm.public.CreatorProfile.where({ userId }).first();
    if (!creator)
        return { missingCreator: true };
    const tier = await prisma_1.db.orm.public.MembershipTier.where({
        id: tierId,
        creatorId: creator.id,
    }).first();
    if (!tier)
        return { missingTier: true };
    const subscriptions = await prisma_1.db.orm.public.Subscription.where({ tierId }).all();
    const activeSubscriptionCount = subscriptions.filter((sub) => sub.status === "Active").length;
    await prisma_1.db.orm.public.MembershipTier.where({ id: tierId, creatorId: creator.id }).updateFirst({
        isActive: false,
        updatedAt: new Date(),
    });
    return {
        deactivated: true,
        activeSubscriptionCount,
        tier: await prisma_1.db.orm.public.MembershipTier.where({ id: tierId, creatorId: creator.id }).first(),
    };
}
