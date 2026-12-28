import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { db } from "../lib/prisma";
import { requireAuth, requireAdmin } from "../middlewares/auth";
import { validate } from "../middlewares/validate";

const router = Router();

const toISO = (v: any) =>
  v instanceof Date ? v.toISOString() : new Date(v).toISOString();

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

// ─── Admin login (public) ───
const adminLoginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});

router.post("/login", validate(adminLoginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await db.orm.public.User.where({ email }).first();
    if (!user || user.role !== "ADMIN") {
      return res.status(401).json({ message: "Invalid admin credentials" });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: "Invalid admin credentials" });
    }

    const token = jwt.sign(
      { userId: user.id, role: "ADMIN" },
      process.env.JWT_SECRET ?? "change-me",
      { expiresIn: "8h" }
    );

    return res.json({
      token,
      admin: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: "ADMIN",
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: err instanceof Error ? err.message : "Admin login failed",
    });
  }
});

router.use(requireAuth, requireAdmin);

// ─── Overview ───
router.get("/overview", async (_req, res) => {
  try {
    const users = await db.orm.public.User.all();
    const creators = await db.orm.public.CreatorProfile.all();
    const activeSubs = await db.orm.public.Subscription.where({
      status: "Active",
    }).all();
    const payments = await db.orm.public.Payment.all();
    const reports = await db.orm.public.Report.all();
    const posts = await db.orm.public.Post.all();
    const settings = await getOrCreateSettings();

    const userById = new Map(users.map((u: any) => [u.id, u]));

    const successful = payments
      .filter((p: any) => p.status === "Successful")
      .sort(
        (a: any, b: any) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    const totalRevenue = successful.reduce(
      (s: number, p: any) => s + p.grossAmount,
      0
    );
    const platformRevenue = successful.reduce(
      (s: number, p: any) => s + p.platformFee,
      0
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
        .reduce((s: number, p: any) => s + p.grossAmount, 0);

      return { label, amount: Math.round(amount * 100) / 100 };
    });

    const openReports = reports.filter((r: any) => r.status === "Open");
    const pendingCreators = creators.filter((c: any) => c.status === "Pending");

    res.json({
      totalUsers: users.length,
      verifiedCreators: creators.filter((c: any) => c.status === "Verified")
        .length,
      pendingCreators: pendingCreators.length,
      activeMemberships: activeSubs.length,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      platformRevenue: Math.round(platformRevenue * 100) / 100,
      openReports: openReports.length,
      flaggedPosts: posts.filter((p: any) => p.status === "Flagged").length,
      platformFeePercent: settings.platformFeePercent,
      currency: settings.currency,
      monthlyRevenue,
      recentTransactions: successful.slice(0, 5).map((p: any) => ({
        id: p.id,
        creatorName: "",
        creatorUsername: "",
        grossAmount: p.grossAmount,
        platformFee: p.platformFee,
        netAmount: p.netAmount,
        status: p.status,
        date: toISO(p.createdAt),
      })),
      pendingCreatorList: pendingCreators.slice(0, 4).map((c: any) => {
        const u = userById.get(c.userId);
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
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load overview" });
  }
});

// ─── Users ───
router.get("/users", async (_req, res) => {
  try {
    const users = await db.orm.public.User.all();
    const sorted = [...users].sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    res.json(
      sorted.map((u: any) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        username: u.username,
        role: u.role,
        status: u.status,
        joinedAt: toISO(u.createdAt),
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load users" });
  }
});

router.patch("/users/:id/status", async (req, res) => {
  try {
    const { status } = req.body as { status: "Active" | "Suspended" };
    await db.orm.public.User.where({ id: req.params.id }).updateFirst({ status });
    const updated = await db.orm.public.User.where({
      id: req.params.id,
    }).first();
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update user status" });
  }
});

// ─── Creators ───
router.get("/creators", async (_req, res) => {
  try {
    const creators = await db.orm.public.CreatorProfile.all();
    const users = await db.orm.public.User.all();
    const userById = new Map(users.map((u: any) => [u.id, u]));

    const sorted = [...creators].sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    res.json(
      sorted.map((c: any) => {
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
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load creators" });
  }
});

router.patch("/creators/:id/status", async (req, res) => {
  try {
    const { status } = req.body as {
      status: "Pending" | "Verified" | "Rejected";
    };
    await db.orm.public.CreatorProfile.where({ id: req.params.id }).updateFirst({
      status,
    });
    const updated = await db.orm.public.CreatorProfile.where({
      id: req.params.id,
    }).first();
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update creator" });
  }
});

// ─── Posts ───
router.get("/posts", async (_req, res) => {
  try {
    const posts = await db.orm.public.Post.all();
    const creators = await db.orm.public.CreatorProfile.all();
    const users = await db.orm.public.User.all();

    const creatorById = new Map(creators.map((c: any) => [c.id, c]));
    const userById = new Map(users.map((u: any) => [u.id, u]));

    const sorted = [...posts].sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    res.json(
      sorted.map((p: any) => {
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
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load posts" });
  }
});

router.patch("/posts/:id/status", async (req, res) => {
  try {
    const { status } = req.body as {
      status: "Published" | "Flagged" | "Removed";
    };
    await db.orm.public.Post.where({ id: req.params.id }).updateFirst({ status });
    const updated = await db.orm.public.Post.where({
      id: req.params.id,
    }).first();
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update post" });
  }
});

// ─── Categories ───
router.get("/categories", async (_req, res) => {
  try {
    const categories = await db.orm.public.Category.all();
    const creators = await db.orm.public.CreatorProfile.all();

    const result = categories
      .map((cat: any) => ({
        ...cat,
        creatorsCount: creators.filter(
          (c: any) => c.category.toLowerCase() === cat.name.toLowerCase()
        ).length,
      }))
      .sort((a: any, b: any) => a.name.localeCompare(b.name));

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load categories" });
  }
});

router.post("/categories", async (req, res) => {
  try {
    const { name, description } = req.body as {
      name: string;
      description?: string;
    };
    const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-");
    const created = await db.orm.public.Category.create({
      name,
      slug,
      description: description ?? null,
      active: true,
    });
    res.status(201).json({ ...created, creatorsCount: 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create category" });
  }
});

router.patch("/categories/:id", async (req, res) => {
  try {
    const { active } = req.body as { active: boolean };
    await db.orm.public.Category.where({ id: req.params.id }).updateFirst({ active });
    const updated = await db.orm.public.Category.where({
      id: req.params.id,
    }).first();
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update category" });
  }
});

router.delete("/categories/:id", async (req, res) => {
  try {
    await db.orm.public.Category.where({ id: req.params.id }).deleteFirst();
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete category" });
  }
});

// ─── Transactions ───
router.get("/transactions", async (_req, res) => {
  try {
    const payments = await db.orm.public.Payment.all();
    const users = await db.orm.public.User.all();
    const creators = await db.orm.public.CreatorProfile.all();

    const userById = new Map(users.map((u: any) => [u.id, u]));
    const creatorById = new Map(creators.map((c: any) => [c.id, c]));

    const sorted = [...payments].sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    res.json(
      sorted.map((p: any) => {
        const creator: any = creatorById.get(p.creatorId);
        const creatorUser: any = creator ? userById.get(creator.userId) : null;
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
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load transactions" });
  }
});

// ─── Reports ───
router.get("/reports", async (_req, res) => {
  try {
    const reports = await db.orm.public.Report.all();
    const sorted = [...reports].sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json(
      sorted.map((r: any) => ({
        ...r,
        createdAt: toISO(r.createdAt),
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load reports" });
  }
});

router.patch("/reports/:id/status", async (req, res) => {
  try {
    const { status } = req.body as {
      status: "Open" | "Resolved" | "Dismissed";
    };
    await db.orm.public.Report.where({ id: req.params.id }).updateFirst({ status });
    const updated = await db.orm.public.Report.where({
      id: req.params.id,
    }).first();
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update report" });
  }
});

// ─── Notifications ───
router.get("/notifications", async (_req, res) => {
  try {
    const notifications = await db.orm.public.Notification.all();
    const sorted = [...notifications].sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    res.json(
      sorted.map((n: any) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        audience: n.audience,
        sentAt: toISO(n.createdAt),
        sentBy: n.sentBy,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load notifications" });
  }
});

router.post("/notifications", async (req, res) => {
  try {
    const { title, message, audience } = req.body as {
      title: string;
      message: string;
      audience: "All" | "Supporters" | "Creators";
    };
    const created = await db.orm.public.Notification.create({
      title,
      message,
      audience,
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
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to send notification" });
  }
});

// ─── Platform settings ───
router.get("/settings", async (_req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({
      platformFeePercent: settings.platformFeePercent,
      currency: settings.currency,
      payoutSchedule: settings.payoutSchedule,
      supportEmail: settings.supportEmail,
      maintenanceMode: settings.maintenanceMode,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load settings" });
  }
});

router.put("/settings", async (req, res) => {
  try {
    const data = req.body as {
      platformFeePercent: number;
      currency: string;
      payoutSchedule: string;
      supportEmail: string;
      maintenanceMode: boolean;
    };

    await getOrCreateSettings();
    await db.orm.public.PlatformSettings.where({ id: "global" }).updateFirst(data);

    const updated = await getOrCreateSettings();
    res.json({
      platformFeePercent: updated.platformFeePercent,
      currency: updated.currency,
      payoutSchedule: updated.payoutSchedule,
      supportEmail: updated.supportEmail,
      maintenanceMode: updated.maintenanceMode,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to save settings" });
  }
});

export default router;
