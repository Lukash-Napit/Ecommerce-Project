import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireSupporter } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { wrap } from "../lib/http";
import { initializeMembershipPayment } from "../services/payment.service";

const router = Router();

router.post(
  "/checkout",
  requireAuth,
  requireSupporter,
  validate(z.object({ body: z.object({ tierIds: z.array(z.string().min(1)).min(1) }).strict() })),
  wrap(async (req, res) => {
    const result = await initializeMembershipPayment((req as any).auth.userId, req.body.tierIds);
    res.status(201).json(result);
  })
);

export default router;