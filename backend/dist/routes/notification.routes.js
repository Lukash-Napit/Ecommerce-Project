"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = require("../lib/prisma");
const helpers_1 = require("../lib/helpers");
const http_1 = require("../lib/http");
const router = (0, express_1.Router)();
router.get("/", (0, http_1.wrap)(async (_req, res) => {
    const notifications = await prisma_1.db.orm.public.Notification.all();
    res.json(notifications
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
exports.default = router;
