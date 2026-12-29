"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bignumber_js_1 = __importDefault(require("bignumber.js"));
const zod_1 = require("zod");
const prisma_1 = require("../lib/prisma");
const helpers_1 = require("../lib/helpers");
const http_1 = require("../lib/http");
const auth_1 = require("../middlewares/auth");
const validate_1 = require("../middlewares/validate");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth, auth_1.requireCreator);
async function getMyCreator(userId) {
    const creator = await prisma_1.db.orm.public.CreatorProfile.where({
        userId,
    }).first();
    if (!creator)
        throw new http_1.HttpError(404, "Creator profile not found");
    return creator;
}
const postSchema = zod_1.z.object({
    body: zod_1.z.object({
        title: zod_1.z.string().min(2),
        excerpt: zod_1.z.string().optional(),
        content: zod_1.z.string().min(1),
        // The create form sends null when no image was selected. Accept that as
        // an empty media URL so the payload matches the nullable database column.
        mediaUrl: zod_1.z.string().nullable().optional(),
        access: zod_1.z.enum(["Everyone", "Basic", "Pro", "Premium"]).default("Everyone"),
        status: zod_1.z.enum(["Draft", "Published"]).default("Published"),
    }),
});
// ─── Dashboard ───
router.get("/dashboard", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const tiers = await prisma_1.db.orm.public.MembershipTier.where({
        creatorId: creator.id,
    }).all();
    const tierIds = new Set(tiers.map((t) => t.id));
    const subscriptions = await prisma_1.db.orm.public.Subscription.all();
    const activeSubs = subscriptions.filter((s) => s.status === "Active" && tierIds.has(s.tierId));
    const payments = await prisma_1.db.orm.public.Payment.where({
        creatorId: creator.id,
    }).all();
    const successful = payments.filter((p) => p.status === "Successful");
    const monthlyEarnings = Array.from({ length: 6 }, (_, i) => {
        const d = new Date();
        d.setMonth(d.getMonth() - (5 - i));
        const label = d.toLocaleString("en-US", { month: "short" });
        const amount = successful
            .filter((p) => {
            const pd = new Date(p.createdAt);
            return (pd.getFullYear() === d.getFullYear() &&
                pd.getMonth() === d.getMonth());
        })
            .reduce((sum, p) => sum + p.netAmount, 0);
        return { label, amount: (0, helpers_1.round2)(amount) };
    });
    const totalEarnings = (0, helpers_1.round2)(successful.reduce((sum, p) => sum + p.netAmount, 0));
    const posts = await prisma_1.db.orm.public.Post.where({
        creatorId: creator.id,
    }).all();
    res.json({
        totalSubscribers: activeSubs.length,
        activeMembers: activeSubs.length,
        monthlyEarnings: totalEarnings,
        totalEarnings,
        postCount: posts.length,
        monthlyEarningsChart: monthlyEarnings,
        recentPosts: posts
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 5)
            .map((p) => ({
            id: p.id,
            title: p.title,
            access: p.access,
            status: p.status,
            createdAt: (0, helpers_1.toISO)(p.createdAt),
        })),
    });
}));
// ─── Creator profile ───
router.get("/profile", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const user = await prisma_1.db.orm.public.User.where({ id: userId }).first();
    res.json({
        id: creator.id,
        displayName: creator.displayName,
        category: creator.category,
        bio: creator.bio ?? "",
        location: creator.location ?? "",
        website: creator.website ?? "",
        avatarUrl: creator.avatarUrl ?? user?.avatarUrl ?? "",
        username: user?.username ?? "",
        status: creator.status,
    });
}));
router.patch("/profile", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const { displayName, category, bio, location, website, avatarUrl } = req.body;
    const updated = await prisma_1.db.orm.public.CreatorProfile.upsert({
        conflictOn: ["id"],
        create: creator,
        update: {
            ...(displayName !== undefined ? { displayName } : {}),
            ...(category !== undefined ? { category } : {}),
            ...(bio !== undefined ? { bio } : {}),
            ...(location !== undefined ? { location } : {}),
            ...(website !== undefined ? { website } : {}),
            ...(avatarUrl !== undefined ? { avatarUrl } : {}),
        },
    });
    res.json(updated);
}));
// ─── Posts ───
router.get("/posts", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const posts = await prisma_1.db.orm.public.Post.where({
        creatorId: creator.id,
    }).all();
    res.json(posts
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((p) => ({
        id: p.id,
        title: p.title,
        excerpt: p.excerpt ?? "",
        content: p.content,
        mediaUrl: p.mediaUrl ?? null,
        access: p.access,
        status: p.status,
        createdAt: (0, helpers_1.toISO)(p.createdAt),
    })));
}));
router.get("/posts/:id", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const post = await prisma_1.db.orm.public.Post.where({ id: String(req.params.id) }).first();
    if (!post || post.creatorId !== creator.id) {
        throw new http_1.HttpError(404, "Post not found");
    }
    res.json({
        id: post.id,
        title: post.title,
        excerpt: post.excerpt ?? "",
        content: post.content,
        mediaUrl: post.mediaUrl ?? null,
        access: post.access,
        status: post.status,
        createdAt: (0, helpers_1.toISO)(post.createdAt),
    });
}));
router.post("/posts", (0, validate_1.validate)(postSchema), (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const { title, excerpt, content, mediaUrl, access, status } = req.body;
    const post = await prisma_1.db.orm.public.Post.create({
        creatorId: creator.id,
        title,
        excerpt: excerpt ?? null,
        content,
        mediaUrl: mediaUrl ?? null,
        access,
        status,
    });
    res.status(201).json(post);
}));
router.patch("/posts/:id", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const post = await prisma_1.db.orm.public.Post.where({ id: String(req.params.id) }).first();
    if (!post || post.creatorId !== creator.id) {
        throw new http_1.HttpError(404, "Post not found");
    }
    const { title, excerpt, content, mediaUrl, access, status } = req.body;
    const updated = await prisma_1.db.orm.public.Post.upsert({
        conflictOn: ["id"],
        create: post,
        update: {
            ...(title !== undefined ? { title } : {}),
            ...(excerpt !== undefined ? { excerpt } : {}),
            ...(content !== undefined ? { content } : {}),
            ...(mediaUrl !== undefined ? { mediaUrl } : {}),
            ...(access !== undefined ? { access } : {}),
            ...(status !== undefined ? { status } : {}),
        },
    });
    res.json(updated);
}));
router.delete("/posts/:id", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const post = await prisma_1.db.orm.public.Post.where({ id: String(req.params.id) }).first();
    if (!post || post.creatorId !== creator.id) {
        throw new http_1.HttpError(404, "Post not found");
    }
    await prisma_1.db.orm.public.Post.where({ id: String(req.params.id) }).deleteFirst();
    res.status(204).send();
}));
// ─── Membership Tiers ───
router.get("/tiers", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const tiers = await prisma_1.db.orm.public.MembershipTier.where({
        creatorId: creator.id,
    }).all();
    res.json([...tiers].sort((a, b) => a.price - b.price));
}));
router.post("/tiers", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const { name, price, benefits } = req.body;
    if (!name?.trim() || !price || price <= 0) {
        throw new http_1.HttpError(400, "Tier name and price are required");
    }
    const created = await prisma_1.db.orm.public.MembershipTier.create({
        creatorId: creator.id,
        name: name.trim(),
        price: new bignumber_js_1.default(Number(price)),
        benefits: Array.isArray(benefits) ? benefits : [],
        isActive: true,
    });
    res.status(201).json(created);
}));
router.patch("/tiers/:id", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const tier = await prisma_1.db.orm.public.MembershipTier.where({
        id: String(req.params.id),
    }).first();
    if (!tier || tier.creatorId !== creator.id) {
        throw new http_1.HttpError(404, "Tier not found");
    }
    const { name, price, benefits, isActive } = req.body;
    const updated = await prisma_1.db.orm.public.MembershipTier.upsert({
        conflictOn: ["id"],
        create: tier,
        update: {
            ...(name !== undefined ? { name } : {}),
            ...(price !== undefined ? { price: new bignumber_js_1.default(Number(price)) } : {}),
            ...(benefits !== undefined ? { benefits } : {}),
            ...(isActive !== undefined ? { isActive } : {}),
        },
    });
    res.json(updated);
}));
router.delete("/tiers/:id", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const tier = await prisma_1.db.orm.public.MembershipTier.where({
        id: String(req.params.id),
    }).first();
    if (!tier || tier.creatorId !== creator.id) {
        throw new http_1.HttpError(404, "Tier not found");
    }
    await prisma_1.db.orm.public.MembershipTier.where({ id: String(req.params.id) }).updateFirst({
        isActive: false,
        updatedAt: new Date(),
    });
    res.status(204).send();
}));
// ─── Subscribers ───
router.get("/subscribers", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const tiers = await prisma_1.db.orm.public.MembershipTier.where({
        creatorId: creator.id,
    }).all();
    const tierById = new Map(tiers.map((t) => [t.id, t]));
    const tierIds = new Set(tiers.map((t) => t.id));
    const subscriptions = await prisma_1.db.orm.public.Subscription.all();
    const activeSubs = subscriptions.filter((s) => s.status === "Active" && tierIds.has(s.tierId));
    const users = await prisma_1.db.orm.public.User.all();
    const userById = new Map(users.map((u) => [u.id, u]));
    res.json(activeSubs.map((s) => {
        const u = userById.get(s.userId);
        const t = tierById.get(s.tierId);
        return {
            id: s.id,
            name: u?.name ?? "",
            email: u?.email ?? "",
            username: u?.username ?? "",
            tierName: t?.name ?? "",
            joinedAt: (0, helpers_1.toISO)(s.createdAt),
        };
    }));
}));
// ─── Earnings ───
router.get("/earnings", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const payments = await prisma_1.db.orm.public.Payment.where({
        creatorId: creator.id,
    }).all();
    const successful = payments.filter((p) => p.status === "Successful");
    const totalGross = (0, helpers_1.round2)(successful.reduce((sum, p) => sum + p.grossAmount, 0));
    const totalPlatformFee = (0, helpers_1.round2)(successful.reduce((sum, p) => sum + p.platformFee, 0));
    const totalNet = (0, helpers_1.round2)(successful.reduce((sum, p) => sum + p.netAmount, 0));
    res.json({
        totalGross,
        totalPlatformFee,
        totalNet,
        payments: successful
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .map((p) => ({
            id: p.id,
            grossAmount: p.grossAmount,
            platformFee: p.platformFee,
            netAmount: p.netAmount,
            date: (0, helpers_1.toISO)(p.createdAt),
        })),
    });
}));
// ─── Analytics ───
router.get("/analytics", (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const creator = await getMyCreator(userId);
    const posts = await prisma_1.db.orm.public.Post.where({
        creatorId: creator.id,
    }).all();
    const tiers = await prisma_1.db.orm.public.MembershipTier.where({
        creatorId: creator.id,
    }).all();
    const tierIds = new Set(tiers.map((t) => t.id));
    const subscriptions = await prisma_1.db.orm.public.Subscription.all();
    const activeSubs = subscriptions.filter((s) => s.status === "Active" && tierIds.has(s.tierId));
    const perTier = tiers.map((t) => ({
        tierId: t.id,
        tierName: t.name,
        subscribers: activeSubs.filter((s) => s.tierId === t.id).length,
    }));
    const payments = await prisma_1.db.orm.public.Payment.where({
        creatorId: creator.id,
    }).all();
    const successful = payments.filter((p) => p.status === "Successful");
    res.json({
        totalPosts: posts.length,
        publishedPosts: posts.filter((p) => p.status === "Published").length,
        draftPosts: posts.filter((p) => p.status === "Draft").length,
        flaggedPosts: posts.filter((p) => p.status === "Flagged").length,
        removedPosts: posts.filter((p) => p.status === "Removed").length,
        totalSubscribers: activeSubs.length,
        subscribersByTier: perTier,
        totalRevenue: (0, helpers_1.round2)(successful.reduce((sum, p) => sum + p.grossAmount, 0)),
        totalEarnings: (0, helpers_1.round2)(successful.reduce((sum, p) => sum + p.netAmount, 0)),
    });
}));
exports.default = router;
