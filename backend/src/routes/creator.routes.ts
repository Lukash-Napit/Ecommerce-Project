import { Router } from "express";
import { db } from "../lib/prisma";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { category, search } = req.query;

    let creators = await db.orm.public.CreatorProfile.where({
      status: "Verified",
    }).all();

    if (category) {
      const cat = String(category).toLowerCase();
      creators = creators.filter((c: any) => c.category.toLowerCase() === cat);
    }

    if (search) {
      const q = String(search).toLowerCase();
      creators = creators.filter(
        (c: any) =>
          c.displayName.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
      );
    }

    const tiers = await db.orm.public.MembershipTier.where({
      isActive: true,
    }).all();

    const result = creators
      .map((c: any) => ({
        ...c,
        tiers: tiers.filter((t: any) => t.creatorId === c.id),
      }))
      .sort((a: any, b: any) => b.followers - a.followers);

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load creators" });
  }
});

router.get("/:username", async (req, res) => {
  try {
    const user = await db.orm.public.User.where({
      username: req.params.username,
    }).first();

    if (!user) {
      return res.status(404).json({ message: "Creator not found" });
    }

    const creator = await db.orm.public.CreatorProfile.where({
      userId: user.id,
      status: "Verified",
    }).first();

    if (!creator) {
      return res.status(404).json({ message: "Creator not found" });
    }

    const tiers = await db.orm.public.MembershipTier.where({
      creatorId: creator.id,
      isActive: true,
    }).all();

    const posts = await db.orm.public.Post.where({
      creatorId: creator.id,
      status: "Published",
    }).all();

    res.json({
      ...creator,
      user: { username: user.username, email: user.email },
      tiers,
      posts,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load creator" });
  }
});

export default router;