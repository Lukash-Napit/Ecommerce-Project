"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = require("../lib/prisma");
const auth_1 = require("../middlewares/auth");
const http_1 = require("../lib/http");
const router = (0, express_1.Router)();
// GET /api/feed - Get personalized feed
router.get("/", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    // Get user's subscriptions
    const subscriptions = await prisma_1.db.orm.public.Subscription.where({
        userId,
        status: "Active",
    }).all();
    const tiers = await prisma_1.db.orm.public.MembershipTier.all();
    const now = Date.now();
    const subscribedTierIds = new Set(subscriptions
        .filter((s) => (!s.startsAt || new Date(s.startsAt).getTime() <= now) &&
        (!s.expiresAt || new Date(s.expiresAt).getTime() > now))
        .map((s) => s.tierId));
    const tierById = new Map(tiers.map((tier) => [tier.id, tier]));
    const accessRank = {
        Everyone: 0,
        Basic: 1,
        Pro: 2,
        Premium: 3,
    };
    const membershipRank = (name) => {
        const normalized = name.toLowerCase();
        if (normalized.includes("premium"))
            return 3;
        if (normalized.includes("pro"))
            return 2;
        if (normalized.includes("basic"))
            return 1;
        return 0;
    };
    // Get all published posts
    const posts = await prisma_1.db.orm.public.Post.where({ status: "Published" }).all();
    const feedPosts = posts.filter((p) => {
        const requiredRank = accessRank[p.access] ?? 0;
        if (requiredRank === 0)
            return true;
        return [...subscribedTierIds].some((tierId) => {
            const tier = tierById.get(tierId);
            return tier?.creatorId === p.creatorId && membershipRank(tier.name) >= requiredRank;
        });
    });
    // Sort by recency (simple recommendation)
    feedPosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    // Get creator info for each post
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const creatorMap = new Map(creators.map((c) => [c.id, c]));
    const feed = feedPosts.map((p) => {
        const creator = creatorMap.get(p.creatorId);
        return {
            id: p.id,
            title: p.title,
            excerpt: p.excerpt,
            content: p.content,
            mediaUrl: p.mediaUrl,
            access: p.access,
            creatorName: creator?.displayName || "Unknown",
            creatorAvatar: creator?.avatarUrl || "",
            createdAt: p.createdAt,
        };
    });
    res.json({ posts: feed });
}));
exports.default = router;
