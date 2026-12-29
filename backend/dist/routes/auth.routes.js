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
const validate_1 = require("../middlewares/validate");
const auth_1 = require("../middlewares/auth");
const http_1 = require("../lib/http");
const router = (0, express_1.Router)();
const registerSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(2),
        email: zod_1.z.string().email(),
        username: zod_1.z.string().min(3),
        password: zod_1.z.string().min(6),
        role: zod_1.z.enum(["SUPPORTER", "CREATOR"]).default("SUPPORTER"),
        category: zod_1.z.string().optional(),
    }),
});
const loginSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        password: zod_1.z.string().min(1),
    }),
});
function tokenFor(user) {
    return jsonwebtoken_1.default.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET ?? "change-me", { expiresIn: "7d" });
}
router.post("/register", (0, validate_1.validate)(registerSchema), (0, http_1.wrap)(async (req, res) => {
    const { name, email, username, password, role, category } = req.body;
    const byEmail = await prisma_1.db.orm.public.User.where({ email }).first();
    const byUsername = await prisma_1.db.orm.public.User.where({ username }).first();
    if (byEmail || byUsername) {
        throw new http_1.HttpError(409, byEmail ? "Email already in use" : "Username already in use");
    }
    const passwordHash = await bcryptjs_1.default.hash(password, 10);
    // Assign a random stock avatar (1 to 10)
    const randomAvatarNum = Math.floor(Math.random() * 10) + 1;
    const avatarUrl = `/avatars/avatar-${randomAvatarNum}.png`;
    const user = await prisma_1.db.orm.public.User.create({
        name,
        email,
        username,
        passwordHash,
        role,
        status: "Active",
        avatarUrl,
    });
    if (role === "CREATOR") {
        await prisma_1.db.orm.public.CreatorProfile.create({
            userId: user.id,
            displayName: name,
            username: username,
            category: category || "General",
            bio: "New creator on CraftFund.",
            status: "Pending",
            avatarUrl: avatarUrl,
        });
    }
    res.status(201).json({
        token: tokenFor(user),
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            username: user.username,
            role: user.role,
            avatarUrl: user.avatarUrl,
        },
    });
}));
router.post("/login", (0, validate_1.validate)(loginSchema), (0, http_1.wrap)(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma_1.db.orm.public.User.where({ email }).first();
    if (!user)
        throw new http_1.HttpError(401, "Invalid credentials");
    if (user.status === "Suspended")
        throw new http_1.HttpError(403, "Account suspended");
    const ok = await bcryptjs_1.default.compare(password, user.passwordHash);
    if (!ok)
        throw new http_1.HttpError(401, "Invalid credentials");
    res.json({
        token: tokenFor(user),
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            username: user.username,
            role: user.role,
            avatarUrl: user.avatarUrl,
        },
    });
}));
router.get("/me", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const user = await prisma_1.db.orm.public.User.where({ id: userId }).first();
    if (!user)
        throw new http_1.HttpError(404, "User not found");
    res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
        avatarUrl: user.avatarUrl,
    });
}));
exports.default = router;
