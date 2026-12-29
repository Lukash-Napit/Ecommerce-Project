"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = require("../lib/prisma");
const http_1 = require("../lib/http");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
router.get("/", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const saved = await prisma_1.db.orm.public.SavedPost.where({ userId }).all();
    const posts = await prisma_1.db.orm.public.Post.all();
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const postById = new Map(posts.map((p) => [p.id, p]));
    const creatorById = new Map(creators.map((c) => [c.id, c]));
    res.json(saved
        .map((s) => {
        const p = postById.get(s.postId);
        if (!p || p.status !== "Published")
            return null;
        const c = creatorById.get(p.creatorId);
        return {
            id: s.id,
            postId: p.id,
            title: p.title,
            excerpt: p.excerpt ?? "",
            access: p.access,
            creatorName: c?.displayName ?? "",
            createdAt: s.createdAt instanceof Date
                ? s.createdAt.toISOString()
                : new Date(s.createdAt).toISOString(),
        };
    })
        .filter(Boolean));
}));
router.post("/:postId", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const postId = String(req.params.postId);
    const post = await prisma_1.db.orm.public.Post.where({ id: postId }).first();
    if (!post || post.status !== "Published") {
        throw new http_1.HttpError(404, "Post not found");
    }
    const existing = await prisma_1.db.orm.public.SavedPost.where({
        userId,
        postId,
    }).first();
    if (existing)
        return res.json(existing);
    const created = await prisma_1.db.orm.public.SavedPost.create({ userId, postId });
    res.status(201).json(created);
}));
router.delete("/:postId", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const postId = String(req.params.postId);
    const existing = await prisma_1.db.orm.public.SavedPost.where({
        userId,
        postId,
    }).first();
    if (existing) {
        await prisma_1.db.orm.public.SavedPost.where({ id: existing.id }).deleteFirst();
    }
    res.status(204).send();
}));
exports.default = router;
