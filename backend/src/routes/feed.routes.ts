import { Router } from "express";
import { db } from "../lib/prisma";
import { requireAuth } from "../middlewares/auth";
import { HttpError, wrap } from "../lib/http";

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

    const subscribedTierIds = new Set(subscriptions.map((s: any) => s.tierId));

    // Get tiers user has access to
    const tiers = await db.orm.public.MembershipTier.all();
    const accessibleTierIds = new Set<string>();
    tiers.forEach((t: any) => {
      if (subscribedTierIds.has(t.id)) {
        accessibleTierIds.add(t.id);
      }
    });

    // Get all published posts
    const posts = await db.orm.public.Post.where({ status: "Published" }).all();

    // Filter: public posts OR posts matching user's tier access
    const feedPosts = posts.filter((p: any) => {
      if (p.access === "Everyone") return true;
      if (p.access === "Basic" && accessibleTierIds.has("basic")) return true;
      if (p.access === "Pro" && accessibleTierIds.has("pro")) return true;
      if (p.access === "Premium" && accessibleTierIds.has("premium")) return true;
      return false;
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
        creatorAvatar: creator?.avatarUrl || "",
        createdAt: p.createdAt,
      };
    });

    res.json({ posts: feed });
  })
);

export default router;