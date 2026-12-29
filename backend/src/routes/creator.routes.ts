import { Router } from "express";
import { z } from "zod";
import {
  createProfile,
  getOwnProfile,
  getPublicProfile,
  updateProfile,
} from "../controllers/creator-profile.controller";
import {
  createTier,
  deleteTier,
  getOwnTiers,
  getPublicTiers,
  updateTier,
} from "../controllers/membership-tier.controller";
import { requireAuth, requireCreator, readAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { createTierSchema, updateTierSchema } from "../validators/membership-tier.validation";
import { db } from "../lib/prisma";
import { HttpError, wrap } from "../lib/http";

import { stockAvatar } from "../lib/helpers";

const router = Router();

const accessRank: Record<string, number> = {
  Everyone: 0,
  Basic: 1,
  Pro: 2,
  Premium: 3,
};

function tierRank(name: string) {
  const n = name.toLowerCase();
  if (n.includes("premium")) return 3;
  if (n.includes("pro")) return 2;
  if (n.includes("basic")) return 1;
  return 0;
}

router.get(
  "/",
  wrap(async (req, res) => {
    const { category, search } = req.query;

    const users = await db.orm.public.User.all();
    const creators = await db.orm.public.CreatorProfile.all();
    const tiers = await db.orm.public.MembershipTier.all();

    const userById = new Map(users.map((u: any) => [u.id, u]));

    let result = creators
      .filter((c: any) => c.status === "Verified")
      .map((c: any) => {
        const u: any = userById.get(c.userId);
        const cTiers = tiers
          .filter((t: any) => t.creatorId === c.id && t.isActive)
          .sort((a: any, b: any) => a.price - b.price);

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
          avatarUrl: stockAvatar(c.avatarUrl ?? u?.avatarUrl, c.id),
          followers: c.followers,
          status: c.status,
          startingPrice: cTiers[0]?.price ?? 0,
          tiers: cTiers,
        };
      });

    if (category && category !== "All") {
      const cat = String(category).toLowerCase();
      result = result.filter((c: any) => c.category.toLowerCase() === cat);
    }

    if (search) {
      const q = String(search).toLowerCase();
      result = result.filter(
        (c: any) =>
          c.name.toLowerCase().includes(q) ||
          c.username.toLowerCase().includes(q) ||
          c.bio.toLowerCase().includes(q)
      );
    }

    res.json(result);
  })
);

router.get(
  "/:creatorId/tiers",
  getPublicTiers
);

router.get(
  "/:username",
  wrap(async (req, res) => {
    const username = String(req.params.username);

    const user = await db.orm.public.User.where({ username }).first();
    if (!user) throw new HttpError(404, "Creator not found");

    const creator = await db.orm.public.CreatorProfile.where({
      userId: user.id,
    }).first();

    if (!creator || creator.status !== "Verified") {
      throw new HttpError(404, "Creator not found");
    }

    const tiers = await db.orm.public.MembershipTier.where({
      creatorId: creator.id,
    }).all();
    const activeTiers = tiers
      .filter((t: any) => t.isActive)
      .sort((a: any, b: any) => a.price - b.price);

    const posts = await db.orm.public.Post.where({
      creatorId: creator.id,
    }).all();

    const publishedPosts = posts
      .filter((p: any) => p.status === "Published")
      .sort(
        (a: any, b: any) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    const auth = readAuth(req);
    let isSubscribed = false;
    let userTierRank = -1;
    let isFollowing = false;

    if (auth?.userId) {
      const subs = await db.orm.public.Subscription.where({
        userId: auth.userId,
      }).all();

      const now = Date.now();
      const activeSubs = subs.filter((s: any) =>
        s.status === "Active" &&
        (!s.startsAt || new Date(s.startsAt).getTime() <= now) &&
        (!s.expiresAt || new Date(s.expiresAt).getTime() > now)
      );
      const tierIds = new Set(activeSubs.map((s: any) => s.tierId));
      const myTiers = activeTiers.filter((t: any) => tierIds.has(t.id));

      if (myTiers.length > 0) {
        isSubscribed = true;
        userTierRank = Math.max(
          ...myTiers.map((t: any) => tierRank(t.name))
        );
      }

      const follow = await db.orm.public.Follow.where({
        followerId: auth.userId,
        creatorId: creator.id,
      }).first();
      isFollowing = Boolean(follow);
    }

    const mappedPosts = publishedPosts.map((p: any) => {
      const requiredRank = accessRank[p.access] ?? 0;
      const canView =
        requiredRank === 0 || (isSubscribed && userTierRank >= requiredRank);

      return {
        id: p.id,
        title: p.title,
        excerpt: p.excerpt ?? "",
        content: canView ? p.content : null,
        mediaUrl: p.mediaUrl ?? null,
        access: p.access,
        locked: !canView,
        createdAt:
          p.createdAt instanceof Date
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
      avatarUrl: stockAvatar(creator.avatarUrl ?? user.avatarUrl, creator.id),
      followers: creator.followers,
      status: creator.status,
      isSubscribed,
      isFollowing,
      tiers: activeTiers,
      posts: mappedPosts,
    });
  })
);

router.post(
  "/:username/follow",
  requireAuth,
  wrap(async (req, res) => {
    const auth = (req as any).auth;
    const username = String(req.params.username);

    const user = await db.orm.public.User.where({ username }).first();
    if (!user) throw new HttpError(404, "Creator not found");

    const creator = await db.orm.public.CreatorProfile.where({
      userId: user.id,
    }).first();
    if (!creator || creator.status !== "Verified") {
      throw new HttpError(404, "Creator not found");
    }

    if (creator.userId === auth.userId) {
      throw new HttpError(400, "You cannot follow yourself");
    }

    const existing = await db.orm.public.Follow.where({
      followerId: auth.userId,
      creatorId: creator.id,
    }).first();

    if (!existing) {
      await db.orm.public.Follow.create({
        followerId: auth.userId,
        creatorId: creator.id,
      });

      await db.orm.public.CreatorProfile.upsert({
        conflictOn: ["id"],
        create: creator,
        update: { followers: creator.followers + 1 },
      });
    }

    res.status(201).json({ following: true });
  })
);

router.delete(
  "/:username/follow",
  requireAuth,
  wrap(async (req, res) => {
    const auth = (req as any).auth;
    const username = String(req.params.username);

    const user = await db.orm.public.User.where({ username }).first();
    if (!user) throw new HttpError(404, "Creator not found");

    const creator = await db.orm.public.CreatorProfile.where({
      userId: user.id,
    }).first();
    if (!creator) throw new HttpError(404, "Creator not found");

    const existing = await db.orm.public.Follow.where({
      followerId: auth.userId,
      creatorId: creator.id,
    }).first();

    if (existing) {
      await db.orm.public.Follow.where({ id: existing.id }).deleteFirst();

      await db.orm.public.CreatorProfile.upsert({
        conflictOn: ["id"],
        create: creator,
        update: { followers: Math.max(creator.followers - 1, 0) },
      });
    }

    res.status(204).send();
  })
);

export default router;
