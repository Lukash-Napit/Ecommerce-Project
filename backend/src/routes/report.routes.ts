import { Router } from "express";
import { z } from "zod";
import { db } from "../lib/prisma";
import { wrap } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";

const router = Router();

const reportSchema = z.object({
  body: z.object({
    targetType: z.enum(["Post", "User", "Creator"]),
    targetId: z.string().min(1),
    targetLabel: z.string().min(1),
    reason: z.string().min(3),
  }),
});

router.post(
  "/",
  requireAuth,
  validate(reportSchema),
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const user = await db.orm.public.User.where({ id: userId }).first();
    const { targetType, targetId, targetLabel, reason } = req.body;

    const report = await db.orm.public.Report.create({
      targetType,
      targetId,
      targetLabel,
      reason,
      reportedBy: user?.username ?? "anonymous",
      status: "Open",
    });

    res.status(201).json(report);
  })
);

export default router;