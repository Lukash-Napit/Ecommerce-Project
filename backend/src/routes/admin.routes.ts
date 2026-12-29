import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { db } from "../lib/prisma";
import { getSettings, round2, toISO } from "../lib/helpers";
import { HttpError, wrap } from "../lib/http";
import { requireAdmin, requireAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";

const router = Router();

const adminLoginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});

// ─── Admin login (public) ───
router.post(
  "/login",
  validate(adminLoginSchema),
  wrap(async (req, res) => {
    const { email, password } = req.body;

    const user = await db.orm.public.User.where({ email }).first();
    if (!user || user.role !== "ADMIN") {
      throw new HttpError(401, "Invalid admin credentials");
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new HttpError(401, "Invalid admin credentials");

    const token = jwt.sign(
      { userId: user.id, role: "ADMIN" },
      process.env.JWT_SECRET ?? "change-me",
      { expiresIn: "8h" }
    );

    res.json({
      token,
      admin: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: "ADMIN",
      },
    });
  })
);

// Everything below requires admin JWT
router.use(requireAuth, requireAdmin);

// ─── Overview ───
router.get(
  "/overview",
  wrap(async (_req, res) => {
    const users = await db.orm.public.User.all();
    const creators = await db.orm.public.CreatorProfile.all();
    const subscriptions = await db.orm.public.Subscription.all();
    const payments = await db.orm.public.Payment.all();
    const reports = await db.orm.public.Report.all();
    const posts = await db.orm.public.Post.all();
    const settings = await getSettings();

    const userById = new Map(users.map((u: any) => [u.id, u]));
    const creatorById = new Map(creators.map((c: any) => [c.id, c]));

    const successful = payments
      .filter((p: any) => p.status === "Successful")
      .sort(
        (a: any, b: any) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    const totalRevenue = round2(
      successful.reduce((sum: number, p: any) => sum + p.grossAmount, 0)
    );
    const platformRevenue = round2(
      successful.reduce((sum: number, p: any) => sum + p.platformFee, 0)
    );

    const monthlyRevenue = Array.from({ length: 6 }, (_, i) => {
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
        .reduce((sum: number, p: any) => sum + p.grossAmount, 0);

      return { label, amount: round2(amount) };
    });

    const openReports = reports.filter((r: any) => r.status === "Open");
    const pendingCreators = creators.filter(
      (c: any) => c.status === "Pending"
    );
    const activeMemberships = subscriptions.filter(
      (s: any) => s.status === "Active"
    ).length;

    res.json({
      totalUsers: users.length,
      verifiedCreators: creators.filter((c: any) => c.status === "Verified")
        .length,
      pendingCreators: pendingCreators.length,
      activeMemberships,
      totalRevenue,
      platformRevenue,
      openReports: openReports.length,
      flaggedPosts: posts.filter((p: any) => p.status === "Flagged").length,
      platformFeePercent: settings.platformFeePercent,
      currency: settings.currency,
      monthlyRevenue,
      recentTransactions: successful.slice(0, 5).map((p: any) => {
        const creator: any = creatorById.get(p.creatorId);
        const creatorUser: any = creator
          ? userById.get(creator.userId)
          : null;
        const payer: any = userById.get(p.userId);

        return {
          id: p.id,
          creatorName: creator?.displayName ?? payer?.name ?? "Unknown",
          creatorUsername: creatorUser?.username ?? payer?.username ?? "",
          grossAmount: p.grossAmount,
          platformFee: p.platformFee,
          netAmount: p.netAmount,
          status: p.status,
          date: toISO(p.createdAt),
        };
      }),
      pendingCreatorList: pendingCreators.slice(0, 4).map((c: any) => {
        const u: any = userById.get(c.userId);
        return {
          id: c.id,
          name: c.displayName,
          username: u?.username ?? "",
          email: u?.email ?? "",
          category: c.category,
          followers: c.followers,
          status: c.status,
          joinedAt: toISO(c.createdAt),
        };
      }),
      openReportList: openReports.slice(0, 4).map((r: any) => ({
        id: r.id,
        targetType: r.targetType,
        targetId: r.targetId,
        targetLabel: r.targetLabel,
        reason: r.reason,
        reportedBy: r.reportedBy,
        status: r.status,
        createdAt: toISO(r.createdAt),
      })),
    });
  })
);

// ─── Users ───
router.get(
  "/users",
  wrap(async (_req, res) => {
    const users = await db.orm.public.User.all();
    res.json(
      [...users]
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .map((u: any) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          username: u.username,
          role: u.role,
          status: u.status,
          joinedAt: toISO(u.createdAt),
        }))
    );
  })
);

router.patch(
  "/users/:id/status",
  wrap(async (req, res) => {
    const { status } = req.body as { status: "Active" | "Suspended" };
    if (!["Active", "Suspended"].includes(status)) {
      throw new HttpError(400, "Invalid status");
    }

    const existing = await db.orm.public.User.where({
      id: String(req.params.id),
    }).first();
    if (!existing) throw new HttpError(404, "User not found");

    const updated = await db.orm.public.User.upsert({
      conflictOn: ["id"],
      create: existing,
      update: { status },
    });

    res.json(updated);
  })
);

// ─── Creators ───
router.get(
  "/creators",
  wrap(async (_req, res) => {
    const creators = await db.orm.public.CreatorProfile.all();
    const users = await db.orm.public.User.all();
    const userById = new Map(users.map((u: any) => [u.id, u]));

    res.json(
      [...creators]
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .map((c: any) => {
          const u: any = userById.get(c.userId);
          return {
            id: c.id,
            name: c.displayName,
            username: u?.username ?? "",
            email: u?.email ?? "",
            category: c.category,
            followers: c.followers,
            status: c.status,
            joinedAt: toISO(c.createdAt),
          };
        })
    );
  })
);

router.patch(
  "/creators/:id/status",
  wrap(async (req, res) => {
    const { status } = req.body as {
      status: "Pending" | "Verified" | "Rejected";
    };
    if (!["Pending", "Verified", "Rejected"].includes(status)) {
      throw new HttpError(400, "Invalid creator status");
    }

    const existing = await db.orm.public.CreatorProfile.where({
      id: String(req.params.id),
    }).first();
    if (!existing) throw new HttpError(404, "Creator not found");

    const updated = await db.orm.public.CreatorProfile.upsert({
      conflictOn: ["id"],
      create: existing,
      update: { status },
    });

    res.json(updated);
  })
);

// ─── Posts ───
router.get(
  "/posts",
  wrap(async (_req, res) => {
    const posts = await db.orm.public.Post.all();
    const creators = await db.orm.public.CreatorProfile.all();
    const users = await db.orm.public.User.all();

    const creatorById = new Map(creators.map((c: any) => [c.id, c]));
    const userById = new Map(users.map((u: any) => [u.id, u]));

    res.json(
      [...posts]
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .map((p: any) => {
          const c: any = creatorById.get(p.creatorId);
          const u: any = c ? userById.get(c.userId) : null;
          return {
            id: p.id,
            title: p.title,
            creatorName: c?.displayName ?? "",
            creatorUsername: u?.username ?? "",
            category: c?.category ?? "",
            access: p.access,
            status: p.status,
            reportCount: p.reportCount,
            createdAt: toISO(p.createdAt),
          };
        })
    );
  })
);

router.patch(
  "/posts/:id/status",
  wrap(async (req, res) => {
    const { status } = req.body as {
      status: "Published" | "Flagged" | "Removed";
    };
    if (!["Published", "Flagged", "Removed"].includes(status)) {
      throw new HttpError(400, "Invalid post status");
    }

    const existing = await db.orm.public.Post.where({
      id: String(req.params.id),
    }).first();
    if (!existing) throw new HttpError(404, "Post not found");

    const updated = await db.orm.public.Post.upsert({
      conflictOn: ["id"],
      create: existing,
      update: { status },
    });

    res.json(updated);
  })
);

// ─── Categories ───
router.get(
  "/categories",
  wrap(async (_req, res) => {
    const categories = await db.orm.public.Category.all();
    const creators = await db.orm.public.CreatorProfile.all();

    res.json(
      categories
        .map((cat: any) => ({
          ...cat,
          creatorsCount: creators.filter(
            (c: any) =>
              c.category.toLowerCase() === cat.name.toLowerCase()
          ).length,
        }))
        .sort((a: any, b: any) => a.name.localeCompare(b.name))
    );
  })
);

router.post(
  "/categories",
  wrap(async (req, res) => {
    const { name, description } = req.body as {
      name?: string;
      description?: string;
    };

    if (!name?.trim()) throw new HttpError(400, "Category name is required");

    const cleanName = name.trim();
    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    const existingName = await db.orm.public.Category.where({
      name: cleanName,
    }).first();
    const existingSlug = await db.orm.public.Category.where({
      slug,
    }).first();

    if (existingName || existingSlug) {
      throw new HttpError(409, "Category already exists");
    }

    const created = await db.orm.public.Category.create({
      name: cleanName,
      slug,
      description: description ?? null,
      active: true,
    });

    res.status(201).json({ ...created, creatorsCount: 0 });
  })
);

router.patch(
  "/categories/:id",
  wrap(async (req, res) => {
    const { active } = req.body as { active?: boolean };
    if (typeof active !== "boolean") {
      throw new HttpError(400, "active must be boolean");
    }

    const existing = await db.orm.public.Category.where({
      id: String(req.params.id),
    }).first();
    if (!existing) throw new HttpError(404, "Category not found");

    const updated = await db.orm.public.Category.upsert({
      conflictOn: ["id"],
      create: existing,
      update: { active },
    });

    res.json(updated);
  })
);

router.delete(
  "/categories/:id",
  wrap(async (req, res) => {
    await db.orm.public.Category.where({ id: String(req.params.id) }).deleteFirst();
    res.status(204).send();
  })
);

// ─── Transactions ───
router.get(
  "/transactions",
  wrap(async (_req, res) => {
    const payments = await db.orm.public.Payment.all();
    const users = await db.orm.public.User.all();
    const creators = await db.orm.public.CreatorProfile.all();

    const userById = new Map(users.map((u: any) => [u.id, u]));
    const creatorById = new Map(creators.map((c: any) => [c.id, c]));

    res.json(
      [...payments]
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .map((p: any) => {
          const creator: any = creatorById.get(p.creatorId);
          const creatorUser: any = creator
            ? userById.get(creator.userId)
            : null;
          const payer: any = userById.get(p.userId);

          return {
            id: p.id,
            creatorName: creator?.displayName ?? payer?.name ?? "Unknown",
            creatorUsername: creatorUser?.username ?? payer?.username ?? "",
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

// ─── Reports ───
router.get(
  "/reports",
  wrap(async (_req, res) => {
    const reports = await db.orm.public.Report.all();
    res.json(
      [...reports]
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .map((r: any) => ({
          ...r,
          createdAt: toISO(r.createdAt),
        }))
    );
  })
);

router.patch(
  "/reports/:id/status",
  wrap(async (req, res) => {
    const { status } = req.body as {
      status: "Open" | "Resolved" | "Dismissed";
    };
    if (!["Open", "Resolved", "Dismissed"].includes(status)) {
      throw new HttpError(400, "Invalid report status");
    }

    const existing = await db.orm.public.Report.where({
      id: String(req.params.id),
    }).first();
    if (!existing) throw new HttpError(404, "Report not found");

    const updated = await db.orm.public.Report.upsert({
      conflictOn: ["id"],
      create: existing,
      update: { status },
    });

    res.json(updated);
  })
);

// ─── Notifications ───
router.get(
  "/notifications",
  wrap(async (_req, res) => {
    const notifications = await db.orm.public.Notification.all();
    res.json(
      [...notifications]
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .map((n: any) => ({
          id: n.id,
          title: n.title,
          message: n.message,
          audience: n.audience,
          sentAt: toISO(n.createdAt),
          sentBy: n.sentBy,
        }))
    );
  })
);

router.post(
  "/notifications",
  wrap(async (req, res) => {
    const { title, message, audience } = req.body as {
      title?: string;
      message?: string;
      audience?: "All" | "Supporters" | "Creators";
    };

    if (!title?.trim() || !message?.trim()) {
      throw new HttpError(400, "Title and message are required");
    }

    const created = await db.orm.public.Notification.create({
      title: title.trim(),
      message: message.trim(),
      audience: audience ?? "All",
      sentBy: "Platform Admin",
    });

    res.status(201).json({
      id: created.id,
      title: created.title,
      message: created.message,
      audience: created.audience,
      sentAt: toISO(created.createdAt),
      sentBy: created.sentBy,
    });
  })
);

// ─── Platform settings ───
router.get(
  "/settings",
  wrap(async (_req, res) => {
    const settings = await getSettings();
    res.json({
      platformFeePercent: settings.platformFeePercent,
      currency: settings.currency,
      payoutSchedule: settings.payoutSchedule,
      supportEmail: settings.supportEmail,
      maintenanceMode: settings.maintenanceMode,
    });
  })
);

router.put(
  "/settings",
  wrap(async (req, res) => {
    const data = req.body as {
      platformFeePercent: number;
      currency: string;
      payoutSchedule: string;
      supportEmail: string;
      maintenanceMode: boolean;
    };

    if (
      Number.isNaN(data.platformFeePercent) ||
      data.platformFeePercent < 0 ||
      data.platformFeePercent > 100
    ) {
      throw new HttpError(400, "platformFeePercent must be between 0 and 100");
    }

    const existing = await getSettings();
    const updated = await db.orm.public.PlatformSettings.upsert({
      conflictOn: ["id"],
      create: { ...existing, ...data },
      update: data,
    });

    res.json({
      platformFeePercent: updated.platformFeePercent,
      currency: updated.currency,
      payoutSchedule: updated.payoutSchedule,
      supportEmail: updated.supportEmail,
      maintenanceMode: updated.maintenanceMode,
    });
  })
);

export default router;
