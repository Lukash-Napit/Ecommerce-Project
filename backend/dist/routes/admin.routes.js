"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const zod_1 = require("zod");
const prisma_1 = require("../lib/prisma");
const helpers_1 = require("../lib/helpers");
const http_1 = require("../lib/http");
const auth_1 = require("../middlewares/auth");
const validate_1 = require("../middlewares/validate");
const router = (0, express_1.Router)();
const adminLoginSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        password: zod_1.z.string().min(1),
    }),
});
// ─── Admin login (public) ───
router.post("/login", (0, validate_1.validate)(adminLoginSchema), (0, http_1.wrap)(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma_1.db.orm.public.User.where({ email }).first();
    if (!user || user.role !== "ADMIN") {
        throw new http_1.HttpError(401, "Invalid admin credentials");
    }
    const ok = await bcryptjs_1.default.compare(password, user.passwordHash);
    if (!ok)
        throw new http_1.HttpError(401, "Invalid admin credentials");
    const token = jsonwebtoken_1.default.sign({ userId: user.id, role: "ADMIN" }, process.env.JWT_SECRET ?? "change-me", { expiresIn: "8h" });
    res.json({
        token,
        admin: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: "ADMIN",
        },
    });
}));
// Everything below requires admin JWT
router.use(auth_1.requireAuth, auth_1.requireAdmin);
// ─── Overview ───
router.get("/overview", (0, http_1.wrap)(async (_req, res) => {
    const users = await prisma_1.db.orm.public.User.all();
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const subscriptions = await prisma_1.db.orm.public.Subscription.all();
    const payments = await prisma_1.db.orm.public.Payment.all();
    const reports = await prisma_1.db.orm.public.Report.all();
    const posts = await prisma_1.db.orm.public.Post.all();
    const settings = await (0, helpers_1.getSettings)();
    const userById = new Map(users.map((u) => [u.id, u]));
    const creatorById = new Map(creators.map((c) => [c.id, c]));
    const successful = payments
        .filter((p) => p.status === "Successful")
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const totalRevenue = (0, helpers_1.round2)(successful.reduce((sum, p) => sum + p.grossAmount, 0));
    const platformRevenue = (0, helpers_1.round2)(successful.reduce((sum, p) => sum + p.platformFee, 0));
    const monthlyRevenue = Array.from({ length: 6 }, (_, i) => {
        const d = new Date();
        d.setMonth(d.getMonth() - (5 - i));
        const label = d.toLocaleString("en-US", { month: "short" });
        const amount = successful
            .filter((p) => {
            const pd = new Date(p.createdAt);
            return (pd.getFullYear() === d.getFullYear() &&
                pd.getMonth() === d.getMonth());
        })
            .reduce((sum, p) => sum + p.grossAmount, 0);
        return { label, amount: (0, helpers_1.round2)(amount) };
    });
    const openReports = reports.filter((r) => r.status === "Open");
    const pendingCreators = creators.filter((c) => c.status === "Pending");
    const activeMemberships = subscriptions.filter((s) => s.status === "Active").length;
    res.json({
        totalUsers: users.length,
        verifiedCreators: creators.filter((c) => c.status === "Verified")
            .length,
        pendingCreators: pendingCreators.length,
        activeMemberships,
        totalRevenue,
        platformRevenue,
        openReports: openReports.length,
        flaggedPosts: posts.filter((p) => p.status === "Flagged").length,
        platformFeePercent: settings.platformFeePercent,
        currency: settings.currency,
        monthlyRevenue,
        recentTransactions: successful.slice(0, 5).map((p) => {
            const creator = creatorById.get(p.creatorId);
            const creatorUser = creator
                ? userById.get(creator.userId)
                : null;
            const payer = userById.get(p.userId);
            return {
                id: p.id,
                creatorName: creator?.displayName ?? payer?.name ?? "Unknown",
                creatorUsername: creatorUser?.username ?? payer?.username ?? "",
                grossAmount: p.grossAmount,
                platformFee: p.platformFee,
                netAmount: p.netAmount,
                status: p.status,
                date: (0, helpers_1.toISO)(p.createdAt),
            };
        }),
        pendingCreatorList: pendingCreators.slice(0, 4).map((c) => {
            const u = userById.get(c.userId);
            return {
                id: c.id,
                name: c.displayName,
                username: u?.username ?? "",
                email: u?.email ?? "",
                category: c.category,
                followers: c.followers,
                status: c.status,
                joinedAt: (0, helpers_1.toISO)(c.createdAt),
            };
        }),
        openReportList: openReports.slice(0, 4).map((r) => ({
            id: r.id,
            targetType: r.targetType,
            targetId: r.targetId,
            targetLabel: r.targetLabel,
            reason: r.reason,
            reportedBy: r.reportedBy,
            status: r.status,
            createdAt: (0, helpers_1.toISO)(r.createdAt),
        })),
    });
}));
// ─── Users ───
router.get("/users", (0, http_1.wrap)(async (_req, res) => {
    const users = await prisma_1.db.orm.public.User.all();
    res.json([...users]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        username: u.username,
        role: u.role,
        status: u.status,
        joinedAt: (0, helpers_1.toISO)(u.createdAt),
    })));
}));
router.patch("/users/:id/status", (0, http_1.wrap)(async (req, res) => {
    const { status } = req.body;
    if (!["Active", "Suspended"].includes(status)) {
        throw new http_1.HttpError(400, "Invalid status");
    }
    const existing = await prisma_1.db.orm.public.User.where({
        id: String(req.params.id),
    }).first();
    if (!existing)
        throw new http_1.HttpError(404, "User not found");
    const updated = await prisma_1.db.orm.public.User.upsert({
        conflictOn: ["id"],
        create: existing,
        update: { status },
    });
    res.json(updated);
}));
// ─── Creators ───
router.get("/creators", (0, http_1.wrap)(async (_req, res) => {
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const users = await prisma_1.db.orm.public.User.all();
    const userById = new Map(users.map((u) => [u.id, u]));
    res.json([...creators]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((c) => {
        const u = userById.get(c.userId);
        return {
            id: c.id,
            name: c.displayName,
            username: u?.username ?? "",
            email: u?.email ?? "",
            category: c.category,
            followers: c.followers,
            status: c.status,
            joinedAt: (0, helpers_1.toISO)(c.createdAt),
        };
    }));
}));
router.patch("/creators/:id/status", (0, http_1.wrap)(async (req, res) => {
    const { status } = req.body;
    if (!["Pending", "Verified", "Rejected"].includes(status)) {
        throw new http_1.HttpError(400, "Invalid creator status");
    }
    const existing = await prisma_1.db.orm.public.CreatorProfile.where({
        id: String(req.params.id),
    }).first();
    if (!existing)
        throw new http_1.HttpError(404, "Creator not found");
    const updated = await prisma_1.db.orm.public.CreatorProfile.upsert({
        conflictOn: ["id"],
        create: existing,
        update: { status },
    });
    res.json(updated);
}));
// ─── Posts ───
router.get("/posts", (0, http_1.wrap)(async (_req, res) => {
    const posts = await prisma_1.db.orm.public.Post.all();
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const users = await prisma_1.db.orm.public.User.all();
    const creatorById = new Map(creators.map((c) => [c.id, c]));
    const userById = new Map(users.map((u) => [u.id, u]));
    res.json([...posts]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((p) => {
        const c = creatorById.get(p.creatorId);
        const u = c ? userById.get(c.userId) : null;
        return {
            id: p.id,
            title: p.title,
            creatorName: c?.displayName ?? "",
            creatorUsername: u?.username ?? "",
            category: c?.category ?? "",
            access: p.access,
            status: p.status,
            reportCount: p.reportCount,
            createdAt: (0, helpers_1.toISO)(p.createdAt),
        };
    }));
}));
router.patch("/posts/:id/status", (0, http_1.wrap)(async (req, res) => {
    const { status } = req.body;
    if (!["Published", "Flagged", "Removed"].includes(status)) {
        throw new http_1.HttpError(400, "Invalid post status");
    }
    const existing = await prisma_1.db.orm.public.Post.where({
        id: String(req.params.id),
    }).first();
    if (!existing)
        throw new http_1.HttpError(404, "Post not found");
    const updated = await prisma_1.db.orm.public.Post.upsert({
        conflictOn: ["id"],
        create: existing,
        update: { status },
    });
    res.json(updated);
}));
// ─── Categories ───
router.get("/categories", (0, http_1.wrap)(async (_req, res) => {
    const categories = await prisma_1.db.orm.public.Category.all();
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    res.json(categories
        .map((cat) => ({
        ...cat,
        creatorsCount: creators.filter((c) => c.category.toLowerCase() === cat.name.toLowerCase()).length,
    }))
        .sort((a, b) => a.name.localeCompare(b.name)));
}));
router.post("/categories", (0, http_1.wrap)(async (req, res) => {
    const { name, description } = req.body;
    if (!name?.trim())
        throw new http_1.HttpError(400, "Category name is required");
    const cleanName = name.trim();
    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const existingName = await prisma_1.db.orm.public.Category.where({
        name: cleanName,
    }).first();
    const existingSlug = await prisma_1.db.orm.public.Category.where({
        slug,
    }).first();
    if (existingName || existingSlug) {
        throw new http_1.HttpError(409, "Category already exists");
    }
    const created = await prisma_1.db.orm.public.Category.create({
        name: cleanName,
        slug,
        description: description ?? null,
        active: true,
    });
    res.status(201).json({ ...created, creatorsCount: 0 });
}));
router.patch("/categories/:id", (0, http_1.wrap)(async (req, res) => {
    const { active } = req.body;
    if (typeof active !== "boolean") {
        throw new http_1.HttpError(400, "active must be boolean");
    }
    const existing = await prisma_1.db.orm.public.Category.where({
        id: String(req.params.id),
    }).first();
    if (!existing)
        throw new http_1.HttpError(404, "Category not found");
    const updated = await prisma_1.db.orm.public.Category.upsert({
        conflictOn: ["id"],
        create: existing,
        update: { active },
    });
    res.json(updated);
}));
router.delete("/categories/:id", (0, http_1.wrap)(async (req, res) => {
    await prisma_1.db.orm.public.Category.where({ id: String(req.params.id) }).deleteFirst();
    res.status(204).send();
}));
// ─── Transactions ───
router.get("/transactions", (0, http_1.wrap)(async (_req, res) => {
    const payments = await prisma_1.db.orm.public.Payment.all();
    const users = await prisma_1.db.orm.public.User.all();
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const userById = new Map(users.map((u) => [u.id, u]));
    const creatorById = new Map(creators.map((c) => [c.id, c]));
    res.json([...payments]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((p) => {
        const creator = creatorById.get(p.creatorId);
        const creatorUser = creator
            ? userById.get(creator.userId)
            : null;
        const payer = userById.get(p.userId);
        return {
            id: p.id,
            creatorName: creator?.displayName ?? payer?.name ?? "Unknown",
            creatorUsername: creatorUser?.username ?? payer?.username ?? "",
            grossAmount: p.grossAmount,
            platformFee: p.platformFee,
            netAmount: p.netAmount,
            status: p.status,
            date: (0, helpers_1.toISO)(p.createdAt),
        };
    }));
}));
// ─── Reports ───
router.get("/reports", (0, http_1.wrap)(async (_req, res) => {
    const reports = await prisma_1.db.orm.public.Report.all();
    res.json([...reports]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((r) => ({
        ...r,
        createdAt: (0, helpers_1.toISO)(r.createdAt),
    })));
}));
router.patch("/reports/:id/status", (0, http_1.wrap)(async (req, res) => {
    const { status } = req.body;
    if (!["Open", "Resolved", "Dismissed"].includes(status)) {
        throw new http_1.HttpError(400, "Invalid report status");
    }
    const existing = await prisma_1.db.orm.public.Report.where({
        id: String(req.params.id),
    }).first();
    if (!existing)
        throw new http_1.HttpError(404, "Report not found");
    const updated = await prisma_1.db.orm.public.Report.upsert({
        conflictOn: ["id"],
        create: existing,
        update: { status },
    });
    res.json(updated);
}));
// ─── Notifications ───
router.get("/notifications", (0, http_1.wrap)(async (_req, res) => {
    const notifications = await prisma_1.db.orm.public.Notification.all();
    res.json([...notifications]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        audience: n.audience,
        sentAt: (0, helpers_1.toISO)(n.createdAt),
        sentBy: n.sentBy,
    })));
}));
router.post("/notifications", (0, http_1.wrap)(async (req, res) => {
    const { title, message, audience } = req.body;
    if (!title?.trim() || !message?.trim()) {
        throw new http_1.HttpError(400, "Title and message are required");
    }
    const created = await prisma_1.db.orm.public.Notification.create({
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
        sentAt: (0, helpers_1.toISO)(created.createdAt),
        sentBy: created.sentBy,
    });
}));
// ─── Platform settings ───
router.get("/settings", (0, http_1.wrap)(async (_req, res) => {
    const settings = await (0, helpers_1.getSettings)();
    res.json({
        platformFeePercent: settings.platformFeePercent,
        currency: settings.currency,
        payoutSchedule: settings.payoutSchedule,
        supportEmail: settings.supportEmail,
        maintenanceMode: settings.maintenanceMode,
    });
}));
router.put("/settings", (0, http_1.wrap)(async (req, res) => {
    const data = req.body;
    if (Number.isNaN(data.platformFeePercent) ||
        data.platformFeePercent < 0 ||
        data.platformFeePercent > 100) {
        throw new http_1.HttpError(400, "platformFeePercent must be between 0 and 100");
    }
    const existing = await (0, helpers_1.getSettings)();
    const updated = await prisma_1.db.orm.public.PlatformSettings.upsert({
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
}));
exports.default = router;
