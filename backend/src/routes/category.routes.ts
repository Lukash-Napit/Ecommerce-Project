import { Router } from "express";
import { db } from "../lib/prisma";
import { wrap } from "../lib/http";

const router = Router();

router.get(
  "/",
  wrap(async (_req, res) => {
    const categories = await db.orm.public.Category.all();
    res.json(
      categories
        .filter((c: any) => c.active)
        .sort((a: any, b: any) => a.name.localeCompare(b.name))
    );
  })
);

export default router;