import { Router } from "express";
import { createClient } from "@supabase/supabase-js";
import multer from "multer";
import { requireAuth, requireCreator } from "../middlewares/auth";
import { HttpError, wrap } from "../lib/http";

const router = Router();
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

const BUCKET = process.env.SUPABASE_BUCKET || "post-images";

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new HttpError(500, "Supabase storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

router.post(
  "/image",
  requireAuth,
  requireCreator,
  upload.single("file"),
  wrap(async (req, res) => {
    if (!req.file) {
      throw new HttpError(400, "No file uploaded");
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(req.file.mimetype)) {
      throw new HttpError(400, "Only JPEG, PNG, and WebP images are allowed");
    }

    const supabase = getSupabaseClient();
    const userId = (req as any).auth.userId;
    const safeName = (req.file.originalname || "image").replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `${userId}/${Date.now()}-${safeName}`;

    // Auto-create bucket if it doesn't exist (idempotent)
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.some((b: any) => b.name === BUCKET)) {
      await supabase.storage.createBucket(BUCKET, { 
        public: true, 
        fileSizeLimit: 2 * 1024 * 1024 
      });
    }

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: true, // Allow overwriting (prevents duplicate filename errors)
      });

    if (error) {
      throw new HttpError(500, `Upload failed: ${error.message}`);
    }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    res.json({ url: data.publicUrl });
  })
);

export default router;