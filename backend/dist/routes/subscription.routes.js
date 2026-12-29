"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentRouter = void 0;
const express_1 = require("express");
const prisma_1 = require("../lib/prisma");
const helpers_1 = require("../lib/helpers");
const http_1 = require("../lib/http");
const auth_1 = require("../middlewares/auth");
const zod_1 = require("zod");
const validate_1 = require("../middlewares/validate");
const payment_service_1 = require("../services/payment.service");
const router = (0, express_1.Router)();
const subscribeSchema = zod_1.z.object({
    body: zod_1.z.object({
        creatorId: zod_1.z.string(),
        tierId: zod_1.z.string(),
    }),
});
router.post("/", auth_1.requireAuth, (0, validate_1.validate)(subscribeSchema), (0, http_1.wrap)(async (req, res) => {
    throw new http_1.HttpError(410, "Direct subscription is disabled. Use /api/payments/initialize.");
}));
router.get("/me", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const subscriptions = await prisma_1.db.orm.public.Subscription.where({
        userId,
    }).all();
    const tiers = await prisma_1.db.orm.public.MembershipTier.all();
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const users = await prisma_1.db.orm.public.User.all();
    const tierById = new Map(tiers.map((t) => [t.id, t]));
    const creatorById = new Map(creators.map((c) => [c.id, c]));
    const userById = new Map(users.map((u) => [u.id, u]));
    const result = subscriptions
        .map((sub) => {
        const tier = tierById.get(sub.tierId);
        const expiresAt = sub.expiresAt ? (0, helpers_1.toISO)(sub.expiresAt) : null;
        const expired = expiresAt !== null && new Date(expiresAt).getTime() <= Date.now();
        const creator = tier ? creatorById.get(tier.creatorId) : null;
        const creatorUser = creator
            ? userById.get(creator.userId)
            : null;
        return {
            id: sub.id,
            status: sub.status === "Active" && expired ? "Expired" : sub.status,
            joinedAt: (0, helpers_1.toISO)(sub.createdAt),
            startsAt: sub.startsAt ? (0, helpers_1.toISO)(sub.startsAt) : null,
            expiresAt,
            tier: tier
                ? {
                    id: tier.id,
                    name: tier.name,
                    price: tier.price,
                }
                : null,
            creator: creator
                ? {
                    id: creator.id,
                    name: creator.displayName,
                    username: creatorUser?.username ?? "",
                    avatarUrl: creator.avatarUrl ?? creatorUser?.avatarUrl ?? "",
                    category: creator.category,
                }
                : null,
        };
    })
        .sort((a, b) => new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime());
    res.json(result);
}));
exports.paymentRouter = (0, express_1.Router)();
const listMyPayments = (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const payments = await prisma_1.db.orm.public.Payment.where({ userId }).all();
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const users = await prisma_1.db.orm.public.User.all();
    const tiers = await prisma_1.db.orm.public.MembershipTier.all();
    const creatorById = new Map(creators.map((c) => [c.id, c]));
    const userById = new Map(users.map((u) => [u.id, u]));
    const tierById = new Map(tiers.map((t) => [t.id, t]));
    res.json(payments
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((p) => {
        const creator = creatorById.get(p.creatorId);
        const creatorUser = creator ? userById.get(creator.userId) : null;
        const tier = p.tierId ? tierById.get(p.tierId) : null;
        return {
            id: p.id,
            creatorName: creator?.displayName ?? "Creator",
            creatorUsername: creatorUser?.username ?? "",
            tierName: tier?.name ?? null,
            grossAmount: p.grossAmount,
            platformFee: p.platformFee,
            netAmount: p.netAmount,
            amount: String(p.amount),
            status: p.status,
            provider: p.provider,
            date: (0, helpers_1.toISO)(p.createdAt),
            completedAt: p.completedAt ? (0, helpers_1.toISO)(p.completedAt) : null,
        };
    }));
});
exports.paymentRouter.post("/initialize", auth_1.requireAuth, auth_1.requireSupporter, (0, validate_1.validate)(zod_1.z.object({
    body: zod_1.z.object({
        tierId: zod_1.z.string().min(1).optional(),
        tierIds: zod_1.z.array(zod_1.z.string().min(1)).min(1).optional(),
    }).strict().refine((body) => Boolean(body.tierId) !== Boolean(body.tierIds), {
        message: "Provide either tierId or tierIds",
    }),
})), (0, http_1.wrap)(async (req, res) => {
    const result = await (0, payment_service_1.initializeMembershipPayment)(req.auth.userId, req.body.tierIds ?? req.body.tierId);
    res.status(201).json(result);
}));
exports.paymentRouter.get("/verify", auth_1.requireAuth, auth_1.requireSupporter, (0, validate_1.validate)(zod_1.z.object({ query: zod_1.z.object({ pidx: zod_1.z.string().min(1) }) })), (0, http_1.wrap)(async (req, res) => {
    const result = await (0, payment_service_1.verifyMembershipPayment)(req.auth.userId, String(req.query.pidx));
    res.json(result);
}));
exports.paymentRouter.get("/me", auth_1.requireAuth, auth_1.requireSupporter, listMyPayments);
exports.paymentRouter.get("/my-payments", auth_1.requireAuth, auth_1.requireSupporter, listMyPayments);
exports.default = router;
