import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { HttpError, wrap } from "../lib/http";

const router = Router();

// POST /api/cart/checkout
router.post(
  "/checkout",
  requireAuth,
  wrap(async (req, res) => {
    throw new HttpError(410, "Cart membership checkout is disabled. Use /api/payments/initialize for each tier.");
  })
);

export default router;
