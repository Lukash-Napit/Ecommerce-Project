import { Router } from "express";
import { db } from "../lib/prisma";
import { HttpError, wrap } from "../lib/http";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get(
  "/",
  requireAuth,
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const saved = await db.orm.public.SavedPost.where({ userId }).all();
    const posts = await db.orm.public.Post.all();
    const creators = await db.orm.public.CreatorProfile.all();

    const postById = new Map(posts.map((p: any) => [p.id, p]));
    const creatorById = new Map(creators.map((c: any) => [c.id, c]));

    res.json(
      saved
        .map((s: any) => {
          const p: any = postById.get(s.postId);
          if (!p || p.status !== "Published") return null;
          const c: any = creatorById.get(p.creatorId);
          return {
            id: s.id,
            postId: p.id,
            title: p.title,
            excerpt: p.excerpt ?? "",
            access: p.access,
            creatorName: c?.displayName ?? "",
            createdAt:
              s.createdAt instanceof Date
                ? s.createdAt.toISOString()
                : new Date(s.createdAt).toISOString(),
          };
        })
        .filter(Boolean)
    );
  })
);

router.post(
  "/:postId",
  requireAuth,
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const postId = String(req.params.postId);

    const post = await db.orm.public.Post.where({ id: postId }).first();
    if (!post || post.status !== "Published") {
      throw new HttpError(404, "Post not found");
    }

    const existing = await db.orm.public.SavedPost.where({
      userId,
      postId,
    }).first();

    if (existing) return res.json(existing);

    const created = await db.orm.public.SavedPost.create({ userId, postId });
    res.status(201).json(created);
  })
);

router.delete(
  "/:postId",
  requireAuth,
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const postId = String(req.params.postId);

    const existing = await db.orm.public.SavedPost.where({
      userId,
      postId,
    }).first();

    if (existing) {
      await db.orm.public.SavedPost.where({ id: existing.id }).deleteFirst();
    }

    res.status(204).send();
  })
);

export default router;
