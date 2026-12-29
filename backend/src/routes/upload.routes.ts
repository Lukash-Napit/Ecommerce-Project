import { Router } from "express";
import { createClient } from "@supabase/supabase-js";
import { requireAuth, requireCreator } from "../middlewares/auth";
import { HttpError, wrap } from "../lib/http";
import multer from "multer";

const router = Router();
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
});

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// POST /api/upload/image
router.post(
  "/image",
  requireAuth,
  requireCreator,
  upload.single("file"),
  wrap(async (req, res) => {
    if (!req.file) {
      throw new HttpError(400, "No file uploaded");
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(req.file.mimetype)) {
      throw new HttpError(400, "Only JPEG, PNG, and WebP images are allowed");
    }

    // Generate unique filename
    const userId = (req as any).auth.userId;
    const filename = `${userId}/${Date.now()}-${req.file.originalname.replace(/\s+/g, "-")}`;

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from("post-images")
      .upload(filename, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (error) {
      throw new HttpError(500, `Upload failed: ${error.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from("post-images")
      .getPublicUrl(filename);

    res.json({ url: publicUrl });
  })
);

export default router;