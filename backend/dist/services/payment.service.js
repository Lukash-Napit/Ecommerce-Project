"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeMembershipPayment = initializeMembershipPayment;
exports.verifyMembershipPayment = verifyMembershipPayment;
const node_crypto_1 = require("node:crypto");
const bignumber_js_1 = __importDefault(require("bignumber.js"));
const prisma_1 = require("../lib/prisma");
const helpers_1 = require("../lib/helpers");
const http_1 = require("../lib/http");
function khaltiConfig() {
    const secretKey = process.env.KHALTI_SECRET_KEY?.trim();
    if (!secretKey) {
        throw new http_1.HttpError(503, "Khalti payments are not configured on the server");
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
            if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
                throw new Error();
        }
        catch {
            throw new http_1.HttpError(500, `${label} must be a valid HTTP or HTTPS URL`);
        }
    }
    return { secretKey, baseUrl, frontendUrl };
}
async function khaltiPost(path, payload) {
    const { secretKey, baseUrl } = khaltiConfig();
    let response;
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
    }
    catch {
        throw new http_1.HttpError(502, "Could not reach Khalti. Please try again later.");
    }
    if (!response.ok) {
        // Khalti documents Expired and User canceled lookup results as HTTP 400
        // responses with a normal status payload. Other provider bodies stay private.
        if (path === "/epayment/lookup/" && response.status === 400) {
            try {
                const body = (await response.json());
                if (body.pidx && body.status)
                    return body;
            }
            catch {
                // Fall through to the safe provider error below.
            }
        }
        throw new http_1.HttpError(502, "Khalti could not process the payment request");
    }
    try {
        return (await response.json());
    }
    catch {
        throw new http_1.HttpError(502, "Khalti returned an invalid response");
    }
}
function addOneMonth(date) {
    const result = new Date(date);
    const day = result.getDate();
    result.setDate(1);
    result.setMonth(result.getMonth() + 1);
    const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
    result.setDate(Math.min(day, lastDay));
    return result;
}
function paymentStatusForProvider(status) {
    switch (status) {
        case "User canceled":
            return "Cancelled";
        case "Expired":
            return "Expired";
        case "Refunded":
        case "Partially Refunded":
            return "Refunded";
        case "Failed":
            return "Failed";
        default:
            return "Pending";
    }
}
async function initializeMembershipPayment(userId, requestedTierIds) {
    const { frontendUrl } = khaltiConfig();
    const tierIds = [...new Set(Array.isArray(requestedTierIds) ? requestedTierIds : [requestedTierIds])];
    if (tierIds.length === 0)
        throw new http_1.HttpError(400, "Add at least one membership tier to your cart");
    const tiers = await Promise.all(tierIds.map((tierId) => prisma_1.db.orm.public.MembershipTier.where({ id: tierId }).first()));
    if (tiers.some((tier) => !tier))
        throw new http_1.HttpError(404, "One or more membership tiers were not found");
    const items = await Promise.all(tiers.map(async (tier) => {
        if (!tier.isActive)
            throw new http_1.HttpError(409, `${tier.name} membership is inactive`);
        const creator = await prisma_1.db.orm.public.CreatorProfile.where({ id: tier.creatorId }).first();
        if (!creator || creator.status !== "Verified")
            throw new http_1.HttpError(404, "A creator in this cart was not found");
        if (creator.userId === userId)
            throw new http_1.HttpError(400, "You cannot purchase your own membership");
        const subscriptions = await prisma_1.db.orm.public.Subscription.where({ userId, tierId: tier.id }).all();
        const now = Date.now();
        if (subscriptions.some((subscription) => subscription.status === "Active" &&
            (!subscription.expiresAt || new Date(subscription.expiresAt).getTime() > now))) {
            throw new http_1.HttpError(409, `You already have an active ${tier.name} membership`);
        }
        return { tier, creator };
    }));
    const settings = await (0, helpers_1.getSettings)();
    const paymentItems = items.map(({ tier, creator }) => {
        const baseAmount = new bignumber_js_1.default(String(tier.price));
        const platformFee = baseAmount.multipliedBy(Number(settings.platformFeePercent) || 0)
            .dividedBy(100).decimalPlaces(2, bignumber_js_1.default.ROUND_HALF_UP);
        const totalAmount = baseAmount.plus(platformFee).decimalPlaces(2, bignumber_js_1.default.ROUND_HALF_UP);
        return { tier, creator, baseAmount, platformFee, totalAmount,
            amountPaisa: totalAmount.multipliedBy(100).integerValue(bignumber_js_1.default.ROUND_HALF_UP).toNumber() };
    });
    const amountPaisa = paymentItems.reduce((sum, item) => sum + item.amountPaisa, 0);
    if (!Number.isSafeInteger(amountPaisa) || amountPaisa < 1000) {
        throw new http_1.HttpError(400, "Khalti requires a payment of at least NPR 10");
    }
    const orderId = `cf-${(0, node_crypto_1.randomUUID)()}`;
    const payments = await prisma_1.db.transaction(async (tx) => {
        const createdPayments = [];
        for (const [index, item] of paymentItems.entries()) {
            createdPayments.push(await tx.orm.public.Payment.create({
                userId,
                creatorId: item.creator.id,
                tierId: item.tier.id,
                provider: "KHALTI",
                purchaseOrderId: `${orderId}-${index + 1}`,
                amount: item.totalAmount,
                amountPaisa: item.amountPaisa,
                grossAmount: item.totalAmount.toNumber(),
                platformFee: item.platformFee.toNumber(),
                netAmount: item.baseAmount.toNumber(),
                status: "Pending",
            }));
        }
        return createdPayments;
    });
    try {
        const supporter = await prisma_1.db.orm.public.User.where({ id: userId }).first();
        const response = await khaltiPost("/epayment/initiate/", {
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
            throw new http_1.HttpError(502, "Khalti returned an incomplete payment response");
        }
        const paymentUrl = new URL(response.payment_url);
        if (paymentUrl.protocol !== "https:" || !paymentUrl.hostname.endsWith(".khalti.com")) {
            throw new http_1.HttpError(502, "Khalti returned an invalid payment URL");
        }
        await prisma_1.db.transaction(async (tx) => {
            for (const payment of payments) {
                await tx.orm.public.Payment.where({ id: payment.id }).updateFirst({ pidx: response.pidx, updatedAt: new Date() });
            }
        });
        return { paymentUrl: paymentUrl.toString(), pidx: response.pidx, paymentIds: payments.map((payment) => payment.id) };
    }
    catch (error) {
        for (const payment of payments) {
            await prisma_1.db.orm.public.Payment.where({ id: payment.id }).updateFirst({ status: "Failed", updatedAt: new Date() });
        }
        throw error;
    }
}
async function verifyMembershipPayment(userId, pidx) {
    const payments = await prisma_1.db.orm.public.Payment.where({ pidx }).all();
    if (payments.length === 0 || payments.some((payment) => payment.provider !== "KHALTI")) {
        throw new http_1.HttpError(404, "Payment not found");
    }
    if (payments.some((payment) => payment.userId !== userId)) {
        throw new http_1.HttpError(403, "This payment does not belong to you");
    }
    if (payments.every((payment) => payment.status === "Successful")) {
        const subscriptions = await Promise.all(payments.map((payment) => prisma_1.db.orm.public.Subscription.where({ paymentId: payment.id }).first()));
        return { status: "Successful", successful: true, subscriptions, subscriptionCount: subscriptions.length };
    }
    const lookup = await khaltiPost("/epayment/lookup/", { pidx });
    if (lookup.pidx !== pidx) {
        throw new http_1.HttpError(502, "Khalti returned a mismatched payment identifier");
    }
    if (lookup.status !== "Completed") {
        const status = paymentStatusForProvider(lookup.status);
        if (status !== "Pending") {
            for (const payment of payments) {
                await prisma_1.db.orm.public.Payment.where({ id: payment.id }).updateFirst({
                    status, transactionId: lookup.transaction_id ?? null, updatedAt: new Date(),
                });
            }
        }
        return { status, successful: false };
    }
    const expectedAmount = payments.reduce((sum, payment) => sum + payment.amountPaisa, 0);
    if (lookup.total_amount !== expectedAmount) {
        for (const payment of payments) {
            await prisma_1.db.orm.public.Payment.where({ id: payment.id }).updateFirst({
                status: "Failed", transactionId: lookup.transaction_id ?? null, updatedAt: new Date(),
            });
        }
        throw new http_1.HttpError(409, "Verified payment amount did not match the order");
    }
    try {
        const subscriptions = await prisma_1.db.transaction(async (tx) => {
            const createdSubscriptions = [];
            for (const payment of payments) {
                const current = await tx.orm.public.Payment.where({ id: payment.id }).first();
                if (!current)
                    throw new http_1.HttpError(404, "Payment not found");
                if (current.status === "Successful") {
                    const existing = await tx.orm.public.Subscription.where({ paymentId: current.id }).first();
                    if (existing) {
                        createdSubscriptions.push(existing);
                        continue;
                    }
                }
                const currentTier = current.tierId
                    ? await tx.orm.public.MembershipTier.where({ id: current.tierId }).first()
                    : null;
                if (!currentTier || currentTier.creatorId !== current.creatorId) {
                    throw new http_1.HttpError(409, "A membership tier no longer matches this payment");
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
    }
    catch (error) {
        // Unique subscription payment IDs make concurrent verification idempotent.
        const refreshedPayments = await prisma_1.db.orm.public.Payment.where({ pidx }).all();
        if (refreshedPayments.length && refreshedPayments.every((payment) => payment.status === "Successful")) {
            const subscriptions = await Promise.all(refreshedPayments.map((payment) => prisma_1.db.orm.public.Subscription.where({ paymentId: payment.id }).first()));
            return { status: "Successful", successful: true, subscriptions };
        }
        throw error;
    }
}
