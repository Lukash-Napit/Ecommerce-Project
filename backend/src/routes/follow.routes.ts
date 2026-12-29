import { Router } from "express";
import { db } from "../lib/prisma";
import { wrap } from "../lib/http";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get(
  "/me",
  requireAuth,
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const follows = await db.orm.public.Follow.where({ followerId: userId }).all();
    const creators = await db.orm.public.CreatorProfile.all();
    const users = await db.orm.public.User.all();

    const creatorById = new Map(creators.map((c: any) => [c.id, c]));
    const userById = new Map(users.map((u: any) => [u.id, u]));

    res.json(
      follows
        .map((f: any) => {
          const c: any = creatorById.get(f.creatorId);
          const u: any = c ? userById.get(c.userId) : null;
          if (!c || !u) return null;
          return {
            id: f.id,
            creatorId: c.id,
            name: c.displayName,
            username: u.username,
            category: c.category,
            avatarUrl: c.avatarUrl ?? u.avatarUrl ?? "",
          };
        })
        .filter(Boolean)
    );
  })
);

export default router;