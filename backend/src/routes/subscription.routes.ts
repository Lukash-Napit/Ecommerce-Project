import { Router } from "express";
import { z } from "zod";
import { db } from "../lib/prisma";
import { requireAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";

const router = Router();

const subscribeSchema = z.object({
  body: z.object({
    creatorId: z.string(),
    tierId: z.string(),
  }),
});

async function getOrCreateSettings() {
  let settings = await db.orm.public.PlatformSettings.where({
    id: "global",
  }).first();

  if (!settings) {
    settings = await db.orm.public.PlatformSettings.create({
      id: "global",
      platformFeePercent: 5,
      currency: "NPR",
      payoutSchedule: "Weekly",
      supportEmail: "support@craftfund.com",
      maintenanceMode: false,
    });
  }
  return settings;
}

router.post("/", requireAuth, validate(subscribeSchema), async (req, res) => {
  try {
    const userId = (req as any).auth.userId;
    const { creatorId, tierId } = req.body;

    const tier = await db.orm.public.MembershipTier.where({ id: tierId }).first();
    if (!tier || tier.creatorId !== creatorId) {
      return res.status(404).json({ message: "Tier not found" });
    }
    if (!tier.isActive) {
      return res.status(409).json({ message: "This membership tier is inactive" });
    }

    const settings = await getOrCreateSettings();
    const tierPrice = tier.price.toNumber();
    const platformFee =
      Math.round(tierPrice * (settings.platformFeePercent / 100) * 100) / 100;
    const netAmount = Math.round((tierPrice - platformFee) * 100) / 100;

    const subscription = await db.orm.public.Subscription.create({
      userId,
      tierId,
      status: "Active",
    });

    const payment = await db.orm.public.Payment.create({
      userId,
      creatorId,
      grossAmount: tierPrice,
      platformFee,
      netAmount,
      status: "Successful",
    });

    res.status(201).json({ subscription, payment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to subscribe" });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).auth.userId;
    const subscriptions = await db.orm.public.Subscription.where({
      userId,
    }).all();

    const tiers = await db.orm.public.MembershipTier.all();
    const creators = await db.orm.public.CreatorProfile.all();
    const users = await db.orm.public.User.all();

    const result = subscriptions.map((sub: any) => {
      const tier = tiers.find((t: any) => t.id === sub.tierId);
      const creator = tier
        ? creators.find((c: any) => c.id === tier.creatorId)
        : null;
      const creatorUser = creator
        ? users.find((u: any) => u.id === creator.userId)
        : null;

      return {
        ...sub,
        tier: tier
          ? {
              ...tier,
              creator: creator
                ? {
                    ...creator,
                    user: creatorUser
                      ? { username: creatorUser.username }
                      : null,
                  }
                : null,
            }
          : null,
      };
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load subscriptions" });
  }
});

export default router;
