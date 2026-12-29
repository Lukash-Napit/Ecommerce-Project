import { Router } from "express";
import { db } from "../lib/prisma";
import { toISO } from "../lib/helpers";
import { HttpError, wrap } from "../lib/http";
import { requireAuth, requireSupporter } from "../middlewares/auth";
import { z } from "zod";
import { validate } from "../middlewares/validate";
import {
  initializeMembershipPayment,
  verifyMembershipPayment,
} from "../services/payment.service";
import { stockAvatar } from "../lib/helpers";

const router = Router();

const subscribeSchema = z.object({
  body: z.object({
    creatorId: z.string(),
    tierId: z.string(),
  }),
});

router.post(
  "/",
  requireAuth,
  validate(subscribeSchema),
  wrap(async (req, res) => {
    throw new HttpError(410, "Direct subscription is disabled. Use /api/payments/initialize.");
  })
);

router.get(
  "/me",
  requireAuth,
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const subscriptions = await db.orm.public.Subscription.where({
      userId,
    }).all();
    const tiers = await db.orm.public.MembershipTier.all();
    const creators = await db.orm.public.CreatorProfile.all();
    const users = await db.orm.public.User.all();

    const tierById = new Map(tiers.map((t: any) => [t.id, t]));
    const creatorById = new Map(creators.map((c: any) => [c.id, c]));
    const userById = new Map(users.map((u: any) => [u.id, u]));

    const result = subscriptions
      .map((sub: any) => {
        const tier: any = tierById.get(sub.tierId);
        const expiresAt = sub.expiresAt ? toISO(sub.expiresAt) : null;
        const expired = expiresAt !== null && new Date(expiresAt).getTime() <= Date.now();
        const creator: any = tier ? creatorById.get(tier.creatorId) : null;
        const creatorUser: any = creator
          ? userById.get(creator.userId)
          : null;

        return {
          id: sub.id,
          status: sub.status === "Active" && expired ? "Expired" : sub.status,
          joinedAt: toISO(sub.createdAt),
          startsAt: sub.startsAt ? toISO(sub.startsAt) : null,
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
                avatarUrl: stockAvatar(creator.avatarUrl ?? creatorUser?.avatarUrl, creator.id),
                category: creator.category,
              }
            : null,
        };
      })
      .sort(
        (a: any, b: any) =>
          new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime()
      );

    res.json(result);
  })
);

export const paymentRouter = Router();

const listMyPayments = wrap(
  async (req, res) => {
    const userId = (req as any).auth.userId;
    const payments = await db.orm.public.Payment.where({ userId }).all();
    const creators = await db.orm.public.CreatorProfile.all();
    const users = await db.orm.public.User.all();
    const tiers = await db.orm.public.MembershipTier.all();

    const creatorById = new Map(creators.map((c: any) => [c.id, c]));
    const userById = new Map(users.map((u: any) => [u.id, u]));
    const tierById = new Map(tiers.map((t: any) => [t.id, t]));

    res.json(
      payments
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((p: any) => {
          const creator: any = creatorById.get(p.creatorId);
          const creatorUser: any = creator ? userById.get(creator.userId) : null;
          const tier: any = p.tierId ? tierById.get(p.tierId) : null;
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
            date: toISO(p.createdAt),
            completedAt: p.completedAt ? toISO(p.completedAt) : null,
          };
        })
    );
  }
);

paymentRouter.post(
  "/initialize",
  requireAuth,
  requireSupporter,
  validate(z.object({
    body: z.object({
      tierId: z.string().min(1).optional(),
      tierIds: z.array(z.string().min(1)).min(1).optional(),
    }).strict().refine((body) => Boolean(body.tierId) !== Boolean(body.tierIds), {
      message: "Provide either tierId or tierIds",
    }),
  })),
  wrap(async (req, res) => {
    const result = await initializeMembershipPayment(
      (req as any).auth.userId,
      req.body.tierIds ?? req.body.tierId!
    );
    res.status(201).json(result);
  })
);

paymentRouter.get(
  "/verify",
  requireAuth,
  requireSupporter,
  validate(z.object({ query: z.object({ pidx: z.string().min(1) }) })),
  wrap(async (req, res) => {
    const result = await verifyMembershipPayment((req as any).auth.userId, String(req.query.pidx));
    res.json(result);
  })
);

paymentRouter.get("/me", requireAuth, requireSupporter, listMyPayments);
paymentRouter.get("/my-payments", requireAuth, requireSupporter, listMyPayments);

export default router;
