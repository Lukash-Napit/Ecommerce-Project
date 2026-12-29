"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../lib/prisma");
const http_1 = require("../lib/http");
const auth_1 = require("../middlewares/auth");
const validate_1 = require("../middlewares/validate");
const router = (0, express_1.Router)();
const reportSchema = zod_1.z.object({
    body: zod_1.z.object({
        targetType: zod_1.z.enum(["Post", "User", "Creator"]),
        targetId: zod_1.z.string().min(1),
        targetLabel: zod_1.z.string().min(1),
        reason: zod_1.z.string().min(3),
    }),
});
router.post("/", auth_1.requireAuth, (0, validate_1.validate)(reportSchema), (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const user = await prisma_1.db.orm.public.User.where({ id: userId }).first();
    const { targetType, targetId, targetLabel, reason } = req.body;
    const report = await prisma_1.db.orm.public.Report.create({
        targetType,
        targetId,
        targetLabel,
        reason,
        reportedBy: user?.username ?? "anonymous",
        status: "Open",
    });
    res.status(201).json(report);
}));
exports.default = router;
