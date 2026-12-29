"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const supabase_js_1 = require("@supabase/supabase-js");
const auth_1 = require("../middlewares/auth");
const http_1 = require("../lib/http");
const multer_1 = __importDefault(require("multer"));
const router = (0, express_1.Router)();
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
});
const supabase = (0, supabase_js_1.createClient)(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
// POST /api/upload/image
router.post("/image", auth_1.requireAuth, auth_1.requireCreator, upload.single("file"), (0, http_1.wrap)(async (req, res) => {
    if (!req.file) {
        throw new http_1.HttpError(400, "No file uploaded");
    }
    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(req.file.mimetype)) {
        throw new http_1.HttpError(400, "Only JPEG, PNG, and WebP images are allowed");
    }
    // Generate unique filename
    const userId = req.auth.userId;
    const filename = `${userId}/${Date.now()}-${req.file.originalname.replace(/\s+/g, "-")}`;
    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
        .from("post-images")
        .upload(filename, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
    });
    if (error) {
        throw new http_1.HttpError(500, `Upload failed: ${error.message}`);
    }
    // Get public URL
    const { data: { publicUrl } } = supabase.storage
        .from("post-images")
        .getPublicUrl(filename);
    res.json({ url: publicUrl });
}));
exports.default = router;
