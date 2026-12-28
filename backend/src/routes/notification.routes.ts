import { Router } from "express";
import { db } from "../lib/prisma";
import { toISO } from "../lib/helpers";
import { wrap } from "../lib/http";

const router = Router();

router.get(
  "/",
  wrap(async (_req, res) => {
    const notifications = await db.orm.public.Notification.all();
    res.json(
      notifications
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .map((n: any) => ({
          id: n.id,
          title: n.title,
          message: n.message,
          audience: n.audience,
          sentAt: toISO(n.createdAt),
          sentBy: n.sentBy,
        }))
    );
  })
);

export default router;