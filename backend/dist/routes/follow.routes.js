"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = require("../lib/prisma");
const http_1 = require("../lib/http");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
router.get("/me", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const follows = await prisma_1.db.orm.public.Follow.where({ followerId: userId }).all();
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const users = await prisma_1.db.orm.public.User.all();
    const creatorById = new Map(creators.map((c) => [c.id, c]));
    const userById = new Map(users.map((u) => [u.id, u]));
    res.json(follows
        .map((f) => {
        const c = creatorById.get(f.creatorId);
        const u = c ? userById.get(c.userId) : null;
        if (!c || !u)
            return null;
        return {
            id: f.id,
            creatorId: c.id,
            name: c.displayName,
            username: u.username,
            category: c.category,
            avatarUrl: c.avatarUrl ?? u.avatarUrl ?? "",
        };
    })
        .filter(Boolean));
}));
exports.default = router;
