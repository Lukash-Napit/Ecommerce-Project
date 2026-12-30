import { Router } from "express";
import { db } from "../lib/prisma";
import { requireAuth } from "../middlewares/auth";
import { wrap } from "../lib/http";
import { stockAvatar, tierRankByPrice } from "../lib/helpers";

const router = Router();

router.get("/", requireAuth, wrap(async (req, res) => {
  const userId = (req as any).auth.userId;
  const myProfile = await db.orm.public.CreatorProfile.where({ userId }).first();
  const myCreatorId = myProfile?.id;

  const subs = await db.orm.public.Subscription.where({ userId }).all();
  const tiers = await db.orm.public.MembershipTier.all();
  const now = Date.now();
  const activeSubs = (subs as any[]).filter((s) =>
    s.status === "Active" &&
    (!s.startsAt || new Date(s.startsAt).getTime() <= now) &&
    (!s.expiresAt || new Date(s.expiresAt).getTime() > now));

  const tierById = new Map((tiers as any[]).map((t) => [t.id, t]));

  // per-creator price-rank map (only active tiers)
  const rankMapByCreator = new Map<string, Map<string, number>>();
  for (const t of tiers as any[]) {
    if (!t.isActive) continue;
    if (!rankMapByCreator.has(t.creatorId)) rankMapByCreator.set(t.creatorId, new Map());
  }
  for (const [cid] of rankMapByCreator) {
    const list = (tiers as any[]).filter((t) => t.creatorId === cid && t.isActive);
    rankMapByCreator.set(cid, tierRankByPrice(list));
  }

  // user's highest rank per creator
  const userRankByCreator = new Map<string, number>();
  for (const s of activeSubs) {
    const tier = tierById.get(s.tierId); if (!tier) continue;
    const rank = rankMapByCreator.get(tier.creatorId)?.get(tier.name) ?? 0;
    userRankByCreator.set(tier.creatorId, Math.max(userRankByCreator.get(tier.creatorId) ?? 0, rank));
  }

  const posts = await db.orm.public.Post.where({ status: "Published" }).all();
  const profiles = await db.orm.public.CreatorProfile.all();
  const profileById = new Map((profiles as any[]).map((p) => [p.id, p]));

  const feed = (posts as any[])
    .filter((p) => {
      if (myCreatorId && p.creatorId === myCreatorId) return true; // creator sees own posts
      const required = p.access === "Everyone" ? 0 : (rankMapByCreator.get(p.creatorId)?.get(p.access) ?? Number.POSITIVE_INFINITY);
      const userRank = userRankByCreator.get(p.creatorId) ?? 0;
      return userRank >= required;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((p) => {
      const c: any = profileById.get(p.creatorId);
      return {
        id: p.id, title: p.title, excerpt: p.excerpt ?? "", content: p.content,
        mediaUrl: p.mediaUrl ?? null, access: p.access,
        creatorName: c?.displayName ?? "Unknown", creatorUsername: c?.username ?? "",
        creatorAvatar: stockAvatar(c?.avatarUrl, c?.id), createdAt: p.createdAt,
      };
    });

  res.json({ posts: feed });
}));

export default router;