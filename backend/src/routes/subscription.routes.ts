import { Router } from "express";
import { z } from "zod";
import { db } from "../lib/prisma";
import { getSettings, round2, toISO } from "../lib/helpers";
import { HttpError, wrap } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";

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
    const userId = (req as any).auth.userId;
    const { creatorId, tierId } = req.body;

    const tier = await db.orm.public.MembershipTier.where({ id: tierId }).first();
    if (!tier || tier.creatorId !== creatorId) {
      throw new HttpError(404, "Membership tier not found");
    }

    const existingSubs = await db.orm.public.Subscription.where({
      userId,
    }).all();

    const alreadyActive = existingSubs.some((s: any) => {
      return s.status === "Active" && s.tierId === tierId;
    });

    if (alreadyActive) {
      throw new HttpError(409, "You are already an active member of this tier");
    }
    if (!tier.isActive) {
      return res.status(409).json({ message: "This membership tier is inactive" });
    }

    const settings = await getSettings();
    const platformFee = round2(
      tier.price * (settings.platformFeePercent / 100)
    );
    const totalCharged = round2(tier.price + platformFee);
    const creatorNet = round2(tier.price);

    const subscription = await db.orm.public.Subscription.create({
      userId,
      tierId,
      status: "Active",
    });

    const payment = await db.orm.public.Payment.create({
      userId,
      creatorId,
      grossAmount: totalCharged,
      platformFee,
      netAmount: creatorNet,
      status: "Successful",
    });

    res.status(201).json({ subscription, payment });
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
        const creator: any = tier ? creatorById.get(tier.creatorId) : null;
        const creatorUser: any = creator
          ? userById.get(creator.userId)
          : null;

        return {
          id: sub.id,
          status: sub.status,
          joinedAt: toISO(sub.createdAt),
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
                avatarUrl:
                  creator.avatarUrl ?? creatorUser?.avatarUrl ?? "",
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

paymentRouter.get(
  "/me",
  requireAuth,
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const payments = await db.orm.public.Payment.where({ userId }).all();
    const creators = await db.orm.public.CreatorProfile.all();
    const users = await db.orm.public.User.all();

    const creatorById = new Map(creators.map((c: any) => [c.id, c]));
    const userById = new Map(users.map((u: any) => [u.id, u]));

    res.json(
      payments
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .map((p: any) => {
          const c: any = creatorById.get(p.creatorId);
          const cu: any = c ? userById.get(c.userId) : null;

          return {
            id: p.id,
            creatorName: c?.displayName ?? "Creator",
            creatorUsername: cu?.username ?? "",
            grossAmount: p.grossAmount,
            platformFee: p.platformFee,
            netAmount: p.netAmount,
            status: p.status,
            date: toISO(p.createdAt),
          };
        })
    );
  })
);

export default router;
