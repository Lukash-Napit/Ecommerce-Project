import { Router } from "express";
import { z } from "zod";
import { db } from "../lib/prisma";
import { requireAuth } from "../middlewares/auth";
import { HttpError, wrap } from "../lib/http";

const router = Router();

const checkoutSchema = z.object({
  body: z.object({
    tierIds: z.array(z.string()).min(1, "Cart is empty"),
  }),
});

// POST /api/cart/checkout
router.post(
  "/checkout",
  requireAuth,
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const { tierIds } = req.body;

    // Get all tiers in cart
    const tiers = await db.orm.public.MembershipTier.all();
    const cartTiers = tiers.filter((t: any) => tierIds.includes(t.id) && t.isActive);

    if (cartTiers.length === 0) {
      throw new HttpError(400, "No valid tiers in cart");
    }

    // Prevent creators from subscribing to their own tiers
    const creatorIds = cartTiers.map((t: any) => t.creatorId);
    if (creatorIds.includes(userId)) {
      throw new HttpError(400, "You cannot subscribe to your own tiers");
    }

    // Check for existing active subscriptions
    const existingSubs = await db.orm.public.Subscription.where({
      userId,
      status: "Active",
    }).all();

    const existingTierIds = new Set(existingSubs.map((s: any) => s.tierId));
    const duplicateTiers = cartTiers.filter((t: any) => existingTierIds.has(t.id));

    if (duplicateTiers.length > 0) {
      throw new HttpError(
        409,
        `Already subscribed to: ${duplicateTiers.map((t: any) => t.name).join(", ")}`
      );
    }

    // Create subscriptions and payments
    const subscriptions = [];
    const payments = [];

    for (const tier of cartTiers) {
      const grossAmount = Number(tier.price);
      const platformFee = Math.round(grossAmount * 0.05 * 100) / 100;
      const netAmount = grossAmount - platformFee;

      const subscription = await db.orm.public.Subscription.create({
        userId,
        tierId: tier.id,
        status: "Active",
      });

      const payment = await db.orm.public.Payment.create({
        userId,
        creatorId: tier.creatorId,
        tierId: tier.id,
        grossAmount,
        platformFee,
        netAmount,
        status: "Successful",
      });

      subscriptions.push(subscription);
      payments.push(payment);
    }

    res.status(201).json({
      message: "Checkout successful",
      subscriptions,
      payments,
      total: cartTiers.reduce((sum, t) => sum + Number(t.price), 0),
    });
  })
);

export default router;