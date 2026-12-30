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

export async function initializeMembershipPayment(userId: string, requestedTierIds: string | string[]) {
  const autoSuccess = process.env.NODE_ENV !== "production" && process.env.KHALTI_AUTO_SUCCESS !== "false";
  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").trim().replace(/\/+$/, "");
  if (!autoSuccess) khaltiConfig();
  const tierIds = [...new Set(Array.isArray(requestedTierIds) ? requestedTierIds : [requestedTierIds])];
  if (tierIds.length === 0) throw new HttpError(400, "Add at least one membership tier to your cart");
  const tiers = await Promise.all(tierIds.map((tierId) => db.orm.public.MembershipTier.where({ id: tierId }).first()));
  if (tiers.some((tier) => !tier)) throw new HttpError(404, "One or more membership tiers were not found");

  const items = await Promise.all(tiers.map(async (tier: any) => {
    if (!tier.isActive) throw new HttpError(409, `${tier.name} membership is inactive`);
    const creator = await db.orm.public.CreatorProfile.where({ id: tier.creatorId }).first();
    if (!creator || creator.status !== "Verified") throw new HttpError(404, "A creator in this cart was not found");
    if (creator.userId === userId) throw new HttpError(400, "You cannot purchase your own membership");

    const subscriptions = await db.orm.public.Subscription.where({ userId, tierId: tier.id }).all();
    const now = Date.now();
    if (subscriptions.some((subscription: any) => subscription.status === "Active" &&
      (!subscription.expiresAt || new Date(subscription.expiresAt).getTime() > now))) {
      throw new HttpError(409, `You already have an active ${tier.name} membership`);
    }
    return { tier, creator };
  }));

  const settings = await getSettings();
  const paymentItems = items.map(({ tier, creator }) => {
    const baseAmount = new BigNumber(String(tier.price));
    const platformFee = baseAmount.multipliedBy(Number(settings.platformFeePercent) || 0)
      .dividedBy(100).decimalPlaces(2, BigNumber.ROUND_HALF_UP);
    const totalAmount = baseAmount.plus(platformFee).decimalPlaces(2, BigNumber.ROUND_HALF_UP);
    return { tier, creator, baseAmount, platformFee, totalAmount,
      amountPaisa: totalAmount.multipliedBy(100).integerValue(BigNumber.ROUND_HALF_UP).toNumber() };
  });
  const amountPaisa = paymentItems.reduce((sum, item) => sum + item.amountPaisa, 0);
  if (!Number.isSafeInteger(amountPaisa) || amountPaisa < 1000) {
    throw new HttpError(400, "Khalti requires a payment of at least NPR 10");
  }

  const orderId = `cf-${randomUUID()}`;
  const payments = await db.transaction(async (tx) => {
    const createdPayments = [];
    for (const [index, item] of paymentItems.entries()) {
      createdPayments.push(await tx.orm.public.Payment.create({
        userId,
        creatorId: item.creator.id,
        tierId: item.tier.id,
        provider: "KHALTI",
        purchaseOrderId: `${orderId}-${index + 1}`,
        amount: item.totalAmount as any,
        amountPaisa: item.amountPaisa,
        grossAmount: item.totalAmount.toNumber(),
        platformFee: item.platformFee.toNumber(),
        netAmount: item.baseAmount.toNumber(),
        status: "Pending",
      }));
    }
    return createdPayments;
  });

  if (autoSuccess) {
    const pidx = `dev-${randomUUID()}`;
    const completedAt = new Date();
    await db.transaction(async (tx) => {
      for (const payment of payments) {
        const startsAt = completedAt;
        await tx.orm.public.Subscription.create({
          userId, tierId: payment.tierId, status: "Active",
          startsAt, expiresAt: addOneMonth(startsAt), paymentId: payment.id,
        });
        await tx.orm.public.Payment.where({ id: payment.id }).updateFirst({
          pidx: payment.id === payments[0].id ? pidx : null,
          status: "Successful", transactionId: pidx, completedAt, updatedAt: completedAt,
        });
      }
    });
    return { paymentUrl: `${frontendUrl}/payment/result?pidx=${encodeURIComponent(pidx)}`, pidx,
      paymentIds: payments.map((payment: any) => payment.id) };
  }

  try {
    const supporter = await db.orm.public.User.where({ id: userId }).first();
    const response = await khaltiPost<KhaltiInitiation>("/epayment/initiate/", {
      return_url: `${frontendUrl}/payment/result`,
      website_url: frontendUrl,
      amount: amountPaisa,
      purchase_order_id: orderId,
      purchase_order_name: `${paymentItems.length} CraftFund membership${paymentItems.length === 1 ? "" : "s"}`,
      ...(supporter
        ? { customer_info: { name: supporter.name, email: supporter.email } }
        : {}),
      amount_breakdown: paymentItems.flatMap(({ tier, baseAmount, platformFee }) => [
        { label: `${tier.name} membership`, amount: baseAmount.multipliedBy(100).toNumber() },
        ...(platformFee.isGreaterThan(0) ? [{ label: `${tier.name} platform fee`, amount: platformFee.multipliedBy(100).toNumber() }] : []),
      ]),
    });

    if (!response.pidx || !response.payment_url) {
      throw new HttpError(502, "Khalti returned an incomplete payment response");
    }
    const paymentUrl = new URL(response.payment_url);
    if (paymentUrl.protocol !== "https:" || !paymentUrl.hostname.endsWith(".khalti.com")) {
      throw new HttpError(502, "Khalti returned an invalid payment URL");
    }

    await db.transaction(async (tx) => {
      await tx.orm.public.Payment.where({ id: payments[0].id }).updateFirst({ pidx: response.pidx, updatedAt: new Date() });
    });

    return { paymentUrl: paymentUrl.toString(), pidx: response.pidx, paymentIds: payments.map((payment: any) => payment.id) };
  } catch (error) {
    for (const payment of payments) {
      await db.orm.public.Payment.where({ id: payment.id }).updateFirst({ status: "Failed", updatedAt: new Date() });
    }
    throw error;
  }
}

export async function verifyMembershipPayment(userId: string, pidx: string) {
  const matchedPayments = await db.orm.public.Payment.where({ pidx }).all();
  if (matchedPayments.length === 0 || matchedPayments.some((payment: any) => payment.provider !== "KHALTI")) {
    throw new HttpError(404, "Payment not found");
  }
  if (matchedPayments.some((payment: any) => payment.userId !== userId)) {
    throw new HttpError(403, "This payment does not belong to you");
  }
  const orderPrefix = String(matchedPayments[0].purchaseOrderId || "").replace(/-\d+$/, "");
  const payments = orderPrefix
    ? (await db.orm.public.Payment.all()).filter((payment: any) =>
      payment.provider === "KHALTI" && payment.purchaseOrderId?.startsWith(`${orderPrefix}-`))
    : matchedPayments;

  if (payments.every((payment: any) => payment.status === "Successful")) {
    const subscriptions = await Promise.all(payments.map((payment: any) =>
      db.orm.public.Subscription.where({ paymentId: payment.id }).first()));
    return { status: "Successful", successful: true, subscriptions, subscriptionCount: subscriptions.length };
  }

  const lookup = await khaltiPost<KhaltiLookup>("/epayment/lookup/", { pidx });
  if (lookup.pidx !== pidx) {
    throw new HttpError(502, "Khalti returned a mismatched payment identifier");
  }

  if (lookup.status !== "Completed") {
    const status = paymentStatusForProvider(lookup.status);
    if (status !== "Pending") {
      for (const payment of payments) {
        await db.orm.public.Payment.where({ id: payment.id }).updateFirst({
          status, transactionId: lookup.transaction_id ?? null, updatedAt: new Date(),
        });
      }
    }
    return { status, successful: false };
  }

  const expectedAmount = payments.reduce((sum: number, payment: any) => sum + payment.amountPaisa, 0);
  if (lookup.total_amount !== expectedAmount) {
    for (const payment of payments) {
      await db.orm.public.Payment.where({ id: payment.id }).updateFirst({
        status: "Failed", transactionId: lookup.transaction_id ?? null, updatedAt: new Date(),
      });
    }
    throw new HttpError(409, "Verified payment amount did not match the order");
  }

  try {
    const subscriptions = await db.transaction(async (tx) => {
      const createdSubscriptions = [];
      for (const payment of payments) {
        const current = await tx.orm.public.Payment.where({ id: payment.id }).first();
        if (!current) throw new HttpError(404, "Payment not found");
        if (current.status === "Successful") {
          const existing = await tx.orm.public.Subscription.where({ paymentId: current.id }).first();
          if (existing) { createdSubscriptions.push(existing); continue; }
        }

        const currentTier = current.tierId
          ? await tx.orm.public.MembershipTier.where({ id: current.tierId }).first()
          : null;
        if (!currentTier || currentTier.creatorId !== current.creatorId) {
          throw new HttpError(409, "A membership tier no longer matches this payment");
        }

        const startsAt = new Date();
        const created = await tx.orm.public.Subscription.create({
          userId: current.userId, tierId: currentTier.id, status: "Active",
          startsAt, expiresAt: addOneMonth(startsAt), paymentId: current.id,
        });
        await tx.orm.public.Payment.upsert({
          conflictOn: ["id"], create: current,
          update: { status: "Successful", transactionId: lookup.transaction_id ?? null,
            completedAt: startsAt, updatedAt: startsAt },
        });
        createdSubscriptions.push(created);
      }
      return createdSubscriptions;
    });
    return { status: "Successful", successful: true, subscriptions, subscriptionCount: subscriptions.length };
  } catch (error) {
    // Unique subscription payment IDs make concurrent verification idempotent.
    const refreshedPayments = await db.orm.public.Payment.where({ pidx }).all();
    if (refreshedPayments.length && refreshedPayments.every((payment: any) => payment.status === "Successful")) {
      const subscriptions = await Promise.all(refreshedPayments.map((payment: any) =>
        db.orm.public.Subscription.where({ paymentId: payment.id }).first()));
      return { status: "Successful", successful: true, subscriptions };
    }
    throw error;
  }
}
