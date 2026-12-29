import { randomUUID } from "node:crypto";
import BigNumber from "bignumber.js";
import { db } from "../lib/prisma";
import { getSettings } from "../lib/helpers";
import { HttpError } from "../lib/http";

type KhaltiInitiation = {
  pidx?: string;
  payment_url?: string;
};

type KhaltiLookup = {
  pidx?: string;
  total_amount?: number;
  status?: string;
  transaction_id?: string | null;
};

function khaltiConfig() {
  const secretKey = process.env.KHALTI_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new HttpError(503, "Khalti payments are not configured on the server");
  }

  const baseUrl = (process.env.KHALTI_BASE_URL || "https://dev.khalti.com/api/v2")
    .trim()
    .replace(/\/+$/, "");
  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173")
    .trim()
    .replace(/\/+$/, "");
  const backendUrl = (process.env.BACKEND_URL || "http://localhost:5000")
    .trim()
    .replace(/\/+$/, "");

  for (const [label, value] of [
    ["KHALTI_BASE_URL", baseUrl],
    ["FRONTEND_URL", frontendUrl],
    ["BACKEND_URL", backendUrl],
  ]) {
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error();
    } catch {
      throw new HttpError(500, `${label} must be a valid HTTP or HTTPS URL`);
    }
  }

  return { secretKey, baseUrl, frontendUrl };
}

async function khaltiPost<T>(path: string, payload: Record<string, unknown>): Promise<T> {
  const { secretKey, baseUrl } = khaltiConfig();
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Key ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new HttpError(502, "Could not reach Khalti. Please try again later.");
  }

  if (!response.ok) {
    // Khalti documents Expired and User canceled lookup results as HTTP 400
    // responses with a normal status payload. Other provider bodies stay private.
    if (path === "/epayment/lookup/" && response.status === 400) {
      try {
        const body = (await response.json()) as KhaltiLookup;
        if (body.pidx && body.status) return body as T;
      } catch {
        // Fall through to the safe provider error below.
      }
    }
    throw new HttpError(502, "Khalti could not process the payment request");
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new HttpError(502, "Khalti returned an invalid response");
  }
}

function addOneMonth(date: Date) {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

function paymentStatusForProvider(status: string | undefined) {
  switch (status) {
    case "User canceled":
      return "Cancelled" as const;
    case "Expired":
      return "Expired" as const;
    case "Refunded":
    case "Partially Refunded":
      return "Refunded" as const;
    case "Failed":
      return "Failed" as const;
    default:
      return "Pending" as const;
  }
}

export async function initializeMembershipPayment(userId: string, tierId: string) {
  const { frontendUrl } = khaltiConfig();
  const tier = await db.orm.public.MembershipTier.where({ id: tierId }).first();
  if (!tier) throw new HttpError(404, "Membership tier not found");
  if (!tier.isActive) throw new HttpError(409, "This membership tier is inactive");

  const creator = await db.orm.public.CreatorProfile.where({ id: tier.creatorId }).first();
  if (!creator || creator.status !== "Verified") {
    throw new HttpError(404, "Creator not found");
  }
  if (creator.userId === userId) {
    throw new HttpError(400, "You cannot purchase your own membership");
  }

  const subscriptions = await db.orm.public.Subscription.where({ userId, tierId }).all();
  const now = Date.now();
  const alreadyActive = subscriptions.some((subscription: any) => {
    if (subscription.status !== "Active") return false;
    return !subscription.expiresAt || new Date(subscription.expiresAt).getTime() > now;
  });
  if (alreadyActive) {
    throw new HttpError(409, "You already have an active membership for this tier");
  }

  const settings = await getSettings();
  const baseAmount = new BigNumber(String(tier.price));
  const platformFee = baseAmount
    .multipliedBy(Number(settings.platformFeePercent) || 0)
    .dividedBy(100)
    .decimalPlaces(2, BigNumber.ROUND_HALF_UP);
  const totalAmount = baseAmount.plus(platformFee).decimalPlaces(2, BigNumber.ROUND_HALF_UP);
  const amountPaisa = totalAmount.multipliedBy(100).integerValue(BigNumber.ROUND_HALF_UP).toNumber();
  if (!Number.isSafeInteger(amountPaisa) || amountPaisa < 1000) {
    throw new HttpError(400, "Khalti requires a payment of at least NPR 10");
  }

  const orderId = `cf-${randomUUID()}`;
  const payment = await db.orm.public.Payment.create({
    userId,
    creatorId: creator.id,
    tierId: tier.id,
    provider: "KHALTI",
    purchaseOrderId: orderId,
    amount: totalAmount as any,
    amountPaisa,
    grossAmount: totalAmount.toNumber(),
    platformFee: platformFee.toNumber(),
    netAmount: baseAmount.toNumber(),
    status: "Pending",
  });

  try {
    const supporter = await db.orm.public.User.where({ id: userId }).first();
    const response = await khaltiPost<KhaltiInitiation>("/epayment/initiate/", {
      return_url: `${frontendUrl}/payment/result`,
      website_url: frontendUrl,
      amount: amountPaisa,
      purchase_order_id: orderId,
      purchase_order_name: `${creator.displayName} ${tier.name} Membership`,
      ...(supporter
        ? { customer_info: { name: supporter.name, email: supporter.email } }
        : {}),
      amount_breakdown: [
        { label: `${tier.name} membership`, amount: baseAmount.multipliedBy(100).toNumber() },
        { label: "Platform fee", amount: platformFee.multipliedBy(100).toNumber() },
      ],
    });

    if (!response.pidx || !response.payment_url) {
      throw new HttpError(502, "Khalti returned an incomplete payment response");
    }
    const paymentUrl = new URL(response.payment_url);
    if (paymentUrl.protocol !== "https:" || !paymentUrl.hostname.endsWith(".khalti.com")) {
      throw new HttpError(502, "Khalti returned an invalid payment URL");
    }

    await db.orm.public.Payment.where({ id: payment.id }).updateFirst({
      pidx: response.pidx,
      updatedAt: new Date(),
    });

    return { paymentUrl: paymentUrl.toString(), pidx: response.pidx, paymentId: payment.id };
  } catch (error) {
    await db.orm.public.Payment.where({ id: payment.id }).updateFirst({
      status: "Failed",
      updatedAt: new Date(),
    });
    throw error;
  }
}

export async function verifyMembershipPayment(userId: string, pidx: string) {
  const payment = await db.orm.public.Payment.where({ pidx }).first();
  if (!payment || payment.provider !== "KHALTI") {
    throw new HttpError(404, "Payment not found");
  }
  if (payment.userId !== userId) throw new HttpError(403, "This payment does not belong to you");

  if (payment.status === "Successful") {
    const subscription = await db.orm.public.Subscription.where({ paymentId: payment.id }).first();
    return { status: "Successful", successful: true, subscription };
  }

  const lookup = await khaltiPost<KhaltiLookup>("/epayment/lookup/", { pidx });
  if (lookup.pidx !== payment.pidx) {
    throw new HttpError(502, "Khalti returned a mismatched payment identifier");
  }

  if (lookup.status !== "Completed") {
    const status = paymentStatusForProvider(lookup.status);
    if (status !== "Pending") {
      await db.orm.public.Payment.where({ id: payment.id }).updateFirst({
        status,
        transactionId: lookup.transaction_id ?? null,
        updatedAt: new Date(),
      });
    }
    return { status, successful: false };
  }

  if (lookup.total_amount !== payment.amountPaisa) {
    await db.orm.public.Payment.where({ id: payment.id }).updateFirst({
      status: "Failed",
      transactionId: lookup.transaction_id ?? null,
      updatedAt: new Date(),
    });
    throw new HttpError(409, "Verified payment amount did not match the order");
  }

  try {
    const subscription = await db.transaction(async (tx) => {
      const current = await tx.orm.public.Payment.where({ id: payment.id }).first();
      if (!current) throw new HttpError(404, "Payment not found");
      if (current.status === "Successful") {
        return await tx.orm.public.Subscription.where({ paymentId: current.id }).first();
      }

      const currentTier = await tx.orm.public.MembershipTier.where({ id: current.tierId }).first();
      if (!currentTier || currentTier.creatorId !== current.creatorId) {
        throw new HttpError(409, "Membership tier no longer matches this payment");
      }

      const startsAt = new Date();
      const created = await tx.orm.public.Subscription.create({
        userId: current.userId,
        tierId: currentTier.id,
        status: "Active",
        startsAt,
        expiresAt: addOneMonth(startsAt),
        paymentId: current.id,
      });

      await tx.orm.public.Payment.upsert({
        conflictOn: ["id"],
        create: current,
        update: {
          status: "Successful",
          transactionId: lookup.transaction_id ?? null,
          completedAt: startsAt,
          updatedAt: startsAt,
        },
      });
      return created;
    });
    return { status: "Successful", successful: true, subscription };
  } catch (error) {
    // A unique paymentId on Subscription makes concurrent verification idempotent.
    const refreshed = await db.orm.public.Payment.where({ id: payment.id }).first();
    if (refreshed?.status === "Successful") {
      const subscription = await db.orm.public.Subscription.where({ paymentId: payment.id }).first();
      return { status: "Successful", successful: true, subscription };
    }
    throw error;
  }
}
