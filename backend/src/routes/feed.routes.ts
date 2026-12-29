import { Router } from "express";
import { db } from "../lib/prisma";
import { requireAuth } from "../middlewares/auth";
import { HttpError, wrap } from "../lib/http";
import { stockAvatar } from "../lib/helpers";

const router = Router();

// GET /api/feed - Get personalized feed
router.get(
  "/",
  requireAuth,
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;

    // Get user's subscriptions
    const subscriptions = await db.orm.public.Subscription.where({
      userId,
      status: "Active",
    }).all();
    const tiers = await db.orm.public.MembershipTier.all();
    const now = Date.now();
    const subscribedTierIds = new Set(
      subscriptions
        .filter((s: any) =>
          (!s.startsAt || new Date(s.startsAt).getTime() <= now) &&
          (!s.expiresAt || new Date(s.expiresAt).getTime() > now)
        )
        .map((s: any) => s.tierId)
    );
    const tierById = new Map(tiers.map((tier: any) => [tier.id, tier]));

    const accessRank: Record<string, number> = {
      Everyone: 0,
      Basic: 1,
      Pro: 2,
      Premium: 3,
    };
    const membershipRank = (name: string) => {
      const normalized = name.toLowerCase();
      if (normalized.includes("premium")) return 3;
      if (normalized.includes("pro")) return 2;
      if (normalized.includes("basic")) return 1;
      return 0;
    };

    // Get all published posts
    const posts = await db.orm.public.Post.where({ status: "Published" }).all();

    const feedPosts = posts.filter((p: any) => {
      const requiredRank = accessRank[p.access] ?? 0;
      if (requiredRank === 0) return true;
      return [...subscribedTierIds].some((tierId) => {
        const tier: any = tierById.get(tierId);
        return tier?.creatorId === p.creatorId && membershipRank(tier.name) >= requiredRank;
      });
    });

    // Sort by recency (simple recommendation)
    feedPosts.sort((a: any, b: any) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    // Get creator info for each post
    const creators = await db.orm.public.CreatorProfile.all();
    const creatorMap = new Map(creators.map((c: any) => [c.id, c]));

    const feed = feedPosts.map((p: any) => {
      const creator = creatorMap.get(p.creatorId);
      return {
        id: p.id,
        title: p.title,
        excerpt: p.excerpt,
        content: p.content,
        mediaUrl: p.mediaUrl,
        access: p.access,
        creatorName: creator?.displayName || "Unknown",
        creatorAvatar: stockAvatar(creator?.avatarUrl, creator?.id),
        createdAt: p.createdAt,
      };
    });

    res.json({ posts: feed });
  })
);

export default router;
