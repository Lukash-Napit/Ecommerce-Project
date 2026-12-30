import { Router } from "express";
import BigNumber from "bignumber.js";
import { z } from "zod";
import { db } from "../lib/prisma";
import { round2, toISO } from "../lib/helpers";
import { HttpError, wrap } from "../lib/http";
import { requireAuth, requireCreator } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { stockAvatar } from "../lib/helpers";

const router = Router();

router.use(requireAuth, requireCreator);

async function getMyCreator(userId: string) {
  const creator = await db.orm.public.CreatorProfile.where({
    userId,
  }).first();
  if (!creator) throw new HttpError(404, "Creator profile not found");
  return creator;
}

const postSchema = z.object({
  body: z.object({
    title: z.string().min(2),
    excerpt: z.string().optional(),
    content: z.string().min(1),
    mediaUrl: z.string().nullable().optional(),
    // ✅ FIX 1: free-text access → supports any tier name (dynamic)
    access: z.string().min(1).default("Everyone"),
    status: z.enum(["Draft", "Published"]).default("Published"),
  }),
});

// ─── Dashboard ───
router.get(
  "/dashboard",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);

    const tiers = await db.orm.public.MembershipTier.where({
      creatorId: creator.id,
    }).all();
    const tierIds = new Set(tiers.map((t: any) => t.id));

    const subscriptions = await db.orm.public.Subscription.all();
    const activeSubs = subscriptions.filter(
      (s: any) => s.status === "Active" && tierIds.has(s.tierId)
    );

    const payments = await db.orm.public.Payment.where({
      creatorId: creator.id,
    }).all();
    const successful = payments.filter((p: any) => p.status === "Successful");

    const monthlyEarnings = Array.from({ length: 6 }, (_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      const label = d.toLocaleString("en-US", { month: "short" });
      const amount = successful
        .filter((p: any) => {
          const pd = new Date(p.createdAt);
          return (
            pd.getFullYear() === d.getFullYear() &&
            pd.getMonth() === d.getMonth()
          );
        })
        .reduce((sum: number, p: any) => sum + p.netAmount, 0);

      return { label, amount: round2(amount) };
    });

    const totalEarnings = round2(
      successful.reduce((sum: number, p: any) => sum + p.netAmount, 0)
    );

    const posts = await db.orm.public.Post.where({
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
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 5)
        .map((p: any) => ({
          id: p.id,
          title: p.title,
          access: p.access,
          status: p.status,
          createdAt: toISO(p.createdAt),
        })),
    });
  })
);

// ─── Creator profile ───
router.get(
  "/profile",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);
    const user = await db.orm.public.User.where({ id: userId }).first();

    res.json({
      id: creator.id,
      displayName: creator.displayName,
      category: creator.category,
      bio: creator.bio ?? "",
      location: creator.location ?? "",
      website: creator.website ?? "",
      avatarUrl: stockAvatar(creator.avatarUrl ?? user?.avatarUrl, creator.id),
      username: user?.username ?? "",
      status: creator.status,
    });
  })
);

router.patch(
  "/profile",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);
    const { displayName, category, bio, location, website, avatarUrl } =
      req.body as any;

    const updated = await db.orm.public.CreatorProfile.upsert({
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
  })
);

// ─── Posts ───
router.get(
  "/posts",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);
    const posts = await db.orm.public.Post.where({
      creatorId: creator.id,
    }).all();

    res.json(
      posts
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .map((p: any) => ({
          id: p.id,
          title: p.title,
          excerpt: p.excerpt ?? "",
          content: p.content,
          mediaUrl: p.mediaUrl ?? null,
          access: p.access,
          status: p.status,
          createdAt: toISO(p.createdAt),
        }))
    );
  })
);

router.get(
  "/posts/:id",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);
    const post = await db.orm.public.Post.where({ id: String(req.params.id) }).first();

    if (!post || post.creatorId !== creator.id) {
      throw new HttpError(404, "Post not found");
    }

    res.json({
      id: post.id,
      title: post.title,
      excerpt: post.excerpt ?? "",
      content: post.content,
      mediaUrl: post.mediaUrl ?? null,
      access: post.access,
      status: post.status,
      createdAt: toISO(post.createdAt),
    });
  })
);

router.post(
  "/posts",
  validate(postSchema),
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);
    const { title, excerpt, content, mediaUrl, access, status } = req.body;

    const post = await db.orm.public.Post.create({
      creatorId: creator.id,
      title,
      excerpt: excerpt ?? null,
      content,
      mediaUrl: mediaUrl ?? null,
      access,
      status,
    });

    res.status(201).json(post);
  })
);

router.patch(
  "/posts/:id",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);
    const post = await db.orm.public.Post.where({ id: String(req.params.id) }).first();

    if (!post || post.creatorId !== creator.id) {
      throw new HttpError(404, "Post not found");
    }

    const { title, excerpt, content, mediaUrl, access, status } =
      req.body as any;

    const updated = await db.orm.public.Post.upsert({
      conflictOn: ["id"],
      create: post,
      update: {
        ...(title !== undefined ? { title } : {}),
        ...(excerpt !== undefined ? { excerpt } : {}),
        ...(content !== undefined ? { content } : {}),
        ...(mediaUrl !== undefined ? { mediaUrl: mediaUrl === "" ? null : mediaUrl } : {}),
        ...(access !== undefined ? { access } : {}),
        ...(status !== undefined ? { status } : {}),
      },
    });

    res.json(updated);
  })
);

router.delete(
  "/posts/:id",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);
    const post = await db.orm.public.Post.where({ id: String(req.params.id) }).first();

    if (!post || post.creatorId !== creator.id) {
      throw new HttpError(404, "Post not found");
    }

    await db.orm.public.Post.where({ id: String(req.params.id) }).deleteFirst();
    res.status(204).send();
  })
);

// ─── Membership Tiers ───
router.get(
  "/tiers",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);
    const tiers = await db.orm.public.MembershipTier.where({
      creatorId: creator.id,
    }).all();

    res.json([...tiers].sort((a: any, b: any) => a.price - b.price));
  })
);

router.post(
  "/tiers",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);
    const { name, price, benefits } = req.body as {
      name: string;
      price: number;
      benefits: string[];
    };

    if (!name?.trim() || !price || price <= 0) {
      throw new HttpError(400, "Tier name and price are required");
    }

    const created = await db.orm.public.MembershipTier.create({
      creatorId: creator.id,
      name: name.trim(),
      price: new BigNumber(Number(price)) as any,
      benefits: Array.isArray(benefits) ? benefits : [],
      isActive: true,
    });

    res.status(201).json(created);
  })
);

router.patch(
  "/tiers/:id",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);
    const tier = await db.orm.public.MembershipTier.where({
      id: String(req.params.id),
    }).first();

    if (!tier || tier.creatorId !== creator.id) {
      throw new HttpError(404, "Tier not found");
    }

    const { name, price, benefits, isActive } = req.body as any;

    const updated = await db.orm.public.MembershipTier.upsert({
      conflictOn: ["id"],
      create: tier,
      update: {
        ...(name !== undefined ? { name } : {}),
        ...(price !== undefined ? { price: new BigNumber(Number(price)) as any } : {}),
        ...(benefits !== undefined ? { benefits } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
    });

    res.json(updated);
  })
);

// ✅ FIX 2: Delete actually removes the row (blocked only when subscribers exist)
router.delete(
  "/tiers/:id",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);
    const tier = await db.orm.public.MembershipTier.where({
      id: String(req.params.id),
    }).first();

    if (!tier || tier.creatorId !== creator.id) {
      throw new HttpError(404, "Tier not found");
    }

    const subs = await db.orm.public.Subscription.where({ tierId: tier.id }).all();
    if (subs.length > 0) {
      throw new HttpError(409, "This tier has subscribers — use Hide instead of Delete.");
    }

    await db.orm.public.MembershipTier.where({ id: tier.id }).deleteFirst();
    res.status(204).send();
  })
);

// ─── Subscribers ───
router.get(
  "/subscribers",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);

    const tiers = await db.orm.public.MembershipTier.where({
      creatorId: creator.id,
    }).all();
    const tierById = new Map(tiers.map((t: any) => [t.id, t]));
    const tierIds = new Set(tiers.map((t: any) => t.id));

    const subscriptions = await db.orm.public.Subscription.all();
    const activeSubs = subscriptions.filter(
      (s: any) => s.status === "Active" && tierIds.has(s.tierId)
    );

    const users = await db.orm.public.User.all();
    const userById = new Map(users.map((u: any) => [u.id, u]));

    res.json(
      activeSubs.map((s: any) => {
        const u: any = userById.get(s.userId);
        const t: any = tierById.get(s.tierId);
        return {
          id: s.id,
          name: u?.name ?? "",
          email: u?.email ?? "",
          username: u?.username ?? "",
          tierName: t?.name ?? "",
          joinedAt: toISO(s.createdAt),
        };
      })
    );
  })
);

// ─── Earnings ───
router.get(
  "/earnings",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);

    const payments = await db.orm.public.Payment.where({
      creatorId: creator.id,
    }).all();
    const successful = payments.filter((p: any) => p.status === "Successful");

    const totalGross = round2(
      successful.reduce((sum: number, p: any) => sum + p.grossAmount, 0)
    );
    const totalPlatformFee = round2(
      successful.reduce((sum: number, p: any) => sum + p.platformFee, 0)
    );
    const totalNet = round2(
      successful.reduce((sum: number, p: any) => sum + p.netAmount, 0)
    );

    res.json({
      totalGross,
      totalPlatformFee,
      totalNet,
      payments: successful
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .map((p: any) => ({
          id: p.id,
          grossAmount: p.grossAmount,
          platformFee: p.platformFee,
          netAmount: p.netAmount,
          date: toISO(p.createdAt),
        })),
    });
  })
);

// ─── Analytics ───
router.get(
  "/analytics",
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const creator = await getMyCreator(userId);

    const posts = await db.orm.public.Post.where({
      creatorId: creator.id,
    }).all();
    const tiers = await db.orm.public.MembershipTier.where({
      creatorId: creator.id,
    }).all();
    const tierIds = new Set(tiers.map((t: any) => t.id));

    const subscriptions = await db.orm.public.Subscription.all();
    const activeSubs = subscriptions.filter(
      (s: any) => s.status === "Active" && tierIds.has(s.tierId)
    );

    const perTier = tiers.map((t: any) => ({
      tierId: t.id,
      tierName: t.name,
      subscribers: activeSubs.filter((s: any) => s.tierId === t.id).length,
    }));

    const payments = await db.orm.public.Payment.where({
      creatorId: creator.id,
    }).all();
    const successful = payments.filter((p: any) => p.status === "Successful");

    res.json({
      totalPosts: posts.length,
      publishedPosts: posts.filter((p: any) => p.status === "Published").length,
      draftPosts: posts.filter((p: any) => p.status === "Draft").length,
      flaggedPosts: posts.filter((p: any) => p.status === "Flagged").length,
      removedPosts: posts.filter((p: any) => p.status === "Removed").length,
      totalSubscribers: activeSubs.length,
      subscribersByTier: perTier,
      totalRevenue: round2(
        successful.reduce((sum: number, p: any) => sum + p.grossAmount, 0)
      ),
      totalEarnings: round2(
        successful.reduce((sum: number, p: any) => sum + p.netAmount, 0)
      ),
    });
  })
);

export default router;