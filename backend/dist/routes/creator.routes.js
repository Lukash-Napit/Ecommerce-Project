"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const membership_tier_controller_1 = require("../controllers/membership-tier.controller");
const auth_1 = require("../middlewares/auth");
const prisma_1 = require("../lib/prisma");
const http_1 = require("../lib/http");
const router = (0, express_1.Router)();
const accessRank = {
    Everyone: 0,
    Basic: 1,
    Pro: 2,
    Premium: 3,
};
function tierRank(name) {
    const n = name.toLowerCase();
    if (n.includes("premium"))
        return 3;
    if (n.includes("pro"))
        return 2;
    if (n.includes("basic"))
        return 1;
    return 0;
}
router.get("/", (0, http_1.wrap)(async (req, res) => {
    const { category, search } = req.query;
    const users = await prisma_1.db.orm.public.User.all();
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const tiers = await prisma_1.db.orm.public.MembershipTier.all();
    const userById = new Map(users.map((u) => [u.id, u]));
    let result = creators
        .filter((c) => c.status === "Verified")
        .map((c) => {
        const u = userById.get(c.userId);
        const cTiers = tiers
            .filter((t) => t.creatorId === c.id && t.isActive)
            .sort((a, b) => a.price - b.price);
        return {
            id: c.id,
            userId: c.userId,
            name: c.displayName,
            username: u?.username ?? "",
            email: u?.email ?? "",
            category: c.category,
            bio: c.bio ?? "",
            location: c.location ?? "",
            website: c.website ?? "",
            avatarUrl: c.avatarUrl ?? u?.avatarUrl ?? "",
            followers: c.followers,
            status: c.status,
            startingPrice: cTiers[0]?.price ?? 0,
            tiers: cTiers,
        };
    });
    if (category && category !== "All") {
        const cat = String(category).toLowerCase();
        result = result.filter((c) => c.category.toLowerCase() === cat);
    }
    if (search) {
        const q = String(search).toLowerCase();
        result = result.filter((c) => c.name.toLowerCase().includes(q) ||
            c.username.toLowerCase().includes(q) ||
            c.bio.toLowerCase().includes(q));
    }
    res.json(result);
}));
router.get("/:creatorId/tiers", membership_tier_controller_1.getPublicTiers);
router.get("/:username", (0, http_1.wrap)(async (req, res) => {
    const username = String(req.params.username);
    const user = await prisma_1.db.orm.public.User.where({ username }).first();
    if (!user)
        throw new http_1.HttpError(404, "Creator not found");
    const creator = await prisma_1.db.orm.public.CreatorProfile.where({
        userId: user.id,
    }).first();
    if (!creator || creator.status !== "Verified") {
        throw new http_1.HttpError(404, "Creator not found");
    }
    const tiers = await prisma_1.db.orm.public.MembershipTier.where({
        creatorId: creator.id,
    }).all();
    const activeTiers = tiers
        .filter((t) => t.isActive)
        .sort((a, b) => a.price - b.price);
    const posts = await prisma_1.db.orm.public.Post.where({
        creatorId: creator.id,
    }).all();
    const publishedPosts = posts
        .filter((p) => p.status === "Published")
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const auth = (0, auth_1.readAuth)(req);
    let isSubscribed = false;
    let userTierRank = -1;
    let isFollowing = false;
    if (auth?.userId) {
        const subs = await prisma_1.db.orm.public.Subscription.where({
            userId: auth.userId,
        }).all();
        const now = Date.now();
        const activeSubs = subs.filter((s) => s.status === "Active" &&
            (!s.startsAt || new Date(s.startsAt).getTime() <= now) &&
            (!s.expiresAt || new Date(s.expiresAt).getTime() > now));
        const tierIds = new Set(activeSubs.map((s) => s.tierId));
        const myTiers = activeTiers.filter((t) => tierIds.has(t.id));
        if (myTiers.length > 0) {
            isSubscribed = true;
            userTierRank = Math.max(...myTiers.map((t) => tierRank(t.name)));
        }
        const follow = await prisma_1.db.orm.public.Follow.where({
            followerId: auth.userId,
            creatorId: creator.id,
        }).first();
        isFollowing = Boolean(follow);
    }
    const mappedPosts = publishedPosts.map((p) => {
        const requiredRank = accessRank[p.access] ?? 0;
        const canView = requiredRank === 0 || (isSubscribed && userTierRank >= requiredRank);
        return {
            id: p.id,
            title: p.title,
            excerpt: p.excerpt ?? "",
            content: canView ? p.content : null,
            mediaUrl: p.mediaUrl ?? null,
            access: p.access,
            locked: !canView,
            createdAt: p.createdAt instanceof Date
                ? p.createdAt.toISOString()
                : new Date(p.createdAt).toISOString(),
        };
    });
    res.json({
        id: creator.id,
        userId: creator.userId,
        name: creator.displayName,
        username: user.username,
        email: user.email,
        category: creator.category,
        bio: creator.bio ?? "",
        location: creator.location ?? "",
        website: creator.website ?? "",
        avatarUrl: creator.avatarUrl ?? user.avatarUrl ?? "",
        followers: creator.followers,
        status: creator.status,
        isSubscribed,
        isFollowing,
        tiers: activeTiers,
        posts: mappedPosts,
    });
}));
router.post("/:username/follow", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    const auth = req.auth;
    const username = String(req.params.username);
    const user = await prisma_1.db.orm.public.User.where({ username }).first();
    if (!user)
        throw new http_1.HttpError(404, "Creator not found");
    const creator = await prisma_1.db.orm.public.CreatorProfile.where({
        userId: user.id,
    }).first();
    if (!creator || creator.status !== "Verified") {
        throw new http_1.HttpError(404, "Creator not found");
    }
    if (creator.userId === auth.userId) {
        throw new http_1.HttpError(400, "You cannot follow yourself");
    }
    const existing = await prisma_1.db.orm.public.Follow.where({
        followerId: auth.userId,
        creatorId: creator.id,
    }).first();
    if (!existing) {
        await prisma_1.db.orm.public.Follow.create({
            followerId: auth.userId,
            creatorId: creator.id,
        });
        await prisma_1.db.orm.public.CreatorProfile.upsert({
            conflictOn: ["id"],
            create: creator,
            update: { followers: creator.followers + 1 },
        });
    }
    res.status(201).json({ following: true });
}));
router.delete("/:username/follow", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    const auth = req.auth;
    const username = String(req.params.username);
    const user = await prisma_1.db.orm.public.User.where({ username }).first();
    if (!user)
        throw new http_1.HttpError(404, "Creator not found");
    const creator = await prisma_1.db.orm.public.CreatorProfile.where({
        userId: user.id,
    }).first();
    if (!creator)
        throw new http_1.HttpError(404, "Creator not found");
    const existing = await prisma_1.db.orm.public.Follow.where({
        followerId: auth.userId,
        creatorId: creator.id,
    }).first();
    if (existing) {
        await prisma_1.db.orm.public.Follow.where({ id: existing.id }).deleteFirst();
        await prisma_1.db.orm.public.CreatorProfile.upsert({
            conflictOn: ["id"],
            create: creator,
            update: { followers: Math.max(creator.followers - 1, 0) },
        });
    }
    res.status(204).send();
}));
exports.default = router;
