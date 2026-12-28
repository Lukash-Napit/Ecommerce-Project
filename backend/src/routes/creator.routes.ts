import { Router } from "express";
import { z } from "zod";
import {
  createProfile,
  getOwnProfile,
  getPublicProfile,
  updateProfile,
} from "../controllers/creator-profile.controller";
import {
  createTier,
  deleteTier,
  getOwnTiers,
  getPublicTiers,
  updateTier,
} from "../controllers/membership-tier.controller";
import { requireAuth, requireCreator } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { createTierSchema, updateTierSchema } from "../validators/membership-tier.validation";
import { db } from "../lib/prisma";

const router = Router();

const usernameSchema = z
  .string()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(/^[a-zA-Z0-9_]+$/, "Username may contain only letters, numbers, and underscores");
const optionalUrl = z.string().url("Must be a valid URL").max(2048).nullable().optional();
const socialLinksSchema = z
  .record(z.string().url("Each social link must be a valid URL").max(2048))
  .refine((links) => Object.keys(links).length <= 20, "At most 20 social links are allowed")
  .nullable()
  .optional();

const createProfileSchema = z.object({
  body: z
    .object({
      displayName: z.string().trim().min(1, "Display name must not be empty").max(100),
      username: usernameSchema,
      bio: z.string().max(2000, "Bio must be at most 2000 characters").nullable().optional(),
      profileImage: optionalUrl,
      coverImage: optionalUrl,
      socialLinks: socialLinksSchema,
    })
    .strict(),
});

const updateProfileSchema = z.object({
  body: z
    .object({
      displayName: z.string().trim().min(1, "Display name must not be empty").max(100).optional(),
      username: usernameSchema.optional(),
      bio: z.string().max(2000, "Bio must be at most 2000 characters").nullable().optional(),
      profileImage: optionalUrl,
      coverImage: optionalUrl,
      socialLinks: socialLinksSchema,
    })
    .strict()
    .refine((body) => Object.keys(body).length > 0, "Provide at least one field to update"),
});

router.post("/profile", requireAuth, requireCreator, validate(createProfileSchema), createProfile);
router.get("/me/profile", requireAuth, requireCreator, getOwnProfile);
router.put("/me/profile", requireAuth, requireCreator, validate(updateProfileSchema), updateProfile);
router.post("/me/tiers", requireAuth, requireCreator, validate(createTierSchema), createTier);
router.get("/me/tiers", requireAuth, requireCreator, getOwnTiers);
router.put("/me/tiers/:tierId", requireAuth, requireCreator, validate(updateTierSchema), updateTier);
router.delete("/me/tiers/:tierId", requireAuth, requireCreator, deleteTier);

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

router.get("/:creatorId/tiers", getPublicTiers);
router.get("/:username", getPublicProfile);

export default router;
