import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { db } from "../lib/prisma";
import { validate } from "../middlewares/validate";
import { requireAuth } from "../middlewares/auth";
import { HttpError, wrap } from "../lib/http";
import { authLimiter } from "../middlewares/rateLimit";

const router = Router();

const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    username: z.string().min(3),
    password: z.string().min(6),
    role: z.enum(["SUPPORTER", "CREATOR"]).default("SUPPORTER"),
    category: z.string().optional(),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});

function tokenFor(user: { id: string; role: string }) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET ?? "change-me",
    { expiresIn: "7d" }
  );
}

router.post(
  "/register", authLimiter,
  validate(registerSchema),
  wrap(async (req, res) => {
    const { name, email, username, password, role, category } = req.body;

    const byEmail = await db.orm.public.User.where({ email }).first();
    const byUsername = await db.orm.public.User.where({ username }).first();

    if (byEmail || byUsername) {
      throw new HttpError(409, byEmail ? "Email already in use" : "Username already in use");
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Assign a random stock avatar (1 to 10)
    const randomAvatarNum = Math.floor(Math.random() * 10) + 1;
    const avatarUrl = `/avatars/avatar-${randomAvatarNum}.png`;

    const user = await db.orm.public.User.create({
      name,
      email,
      username,
      passwordHash,
      role,
      status: "Active",
      avatarUrl, 
    });

    if (role === "CREATOR") {
      await db.orm.public.CreatorProfile.create({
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
  })
);

router.post(
  "/login", authLimiter,
  validate(loginSchema),
  wrap(async (req, res) => {
    const { email, password } = req.body;

    const user = await db.orm.public.User.where({ email }).first();
    if (!user) throw new HttpError(401, "Invalid credentials");
    if (user.status === "Suspended") throw new HttpError(403, "Account suspended");

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new HttpError(401, "Invalid credentials");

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
  })
);

router.get(
  "/me",
  requireAuth,
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const user = await db.orm.public.User.where({ id: userId }).first();
    if (!user) throw new HttpError(404, "User not found");

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      avatarUrl: user.avatarUrl,
    });
  })
);

export default router;