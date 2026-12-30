import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes";
import categoryRoutes from "./routes/category.routes";
import creatorRoutes from "./routes/creator.routes";
import followRoutes from "./routes/follow.routes";
import savedRoutes from "./routes/saved.routes";
import subscriptionRoutes, {
  paymentRouter,
} from "./routes/subscription.routes";
import creatorStudioRoutes from "./routes/creator-studio.routes";
import shopRoutes from "./routes/shop.routes";
import notificationRoutes from "./routes/notification.routes";
import reportRoutes from "./routes/report.routes";
import adminRoutes from "./routes/admin.routes";
import { connectDb } from "./prisma/db";

import feedRoutes from "./routes/feed.routes";
import uploadRoutes from "./routes/upload.routes";
import cartRoutes from "./routes/cart.routes";

import { generalLimiter } from "./middlewares/rateLimit";

dotenv.config();

const app = express();

// ✅ CORS: allow localhost + configured frontend + any Vercel preview domain
const allowed = [
  "http://localhost:5173",
  process.env.FRONTEND_URL,
].filter(Boolean) as string[];

app.use(cors({
  origin(origin, cb) {
    if (!origin || allowed.includes(origin) || origin.endsWith(".vercel.app")) {
      return cb(null, true);
    }
    cb(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// ✅ Lazy-connect the DB once, before any route that needs it.
// (Vercel serverless has no startup hook, so we open the connection on first request.)
let dbReady: Promise<void> | null = null;
app.use(async (_req, res, next) => {
  try {
    if (!dbReady) dbReady = connectDb();
    await dbReady;
    next();
  } catch (err) {
    next(err);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/creators", creatorRoutes);
app.use("/api/follows", followRoutes);
app.use("/api/saved-posts", savedRoutes);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/payments", paymentRouter);
app.use("/api/creator", creatorStudioRoutes);
app.use("/api/shop", shopRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/admin", adminRoutes);

app.use("/api/feed", feedRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/cart", cartRoutes);

app.use(generalLimiter); // Apply to all routes

app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  if (res.headersSent) return;
  const status = Number.isInteger(err?.status) ? err.status : 500;
  res.status(status).json({ message: err?.message ?? "Internal server error" });
});

// Vercel serverless entry point (no app.listen)
export default app;