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
async function initializeMembershipPayment(userId, tierId) {
    const { frontendUrl } = khaltiConfig();
    const tier = await prisma_1.db.orm.public.MembershipTier.where({ id: tierId }).first();
    if (!tier)
        throw new http_1.HttpError(404, "Membership tier not found");
    if (!tier.isActive)
        throw new http_1.HttpError(409, "This membership tier is inactive");
    const creator = await prisma_1.db.orm.public.CreatorProfile.where({ id: tier.creatorId }).first();
    if (!creator || creator.status !== "Verified") {
        throw new http_1.HttpError(404, "Creator not found");
    }
    if (creator.userId === userId) {
        throw new http_1.HttpError(400, "You cannot purchase your own membership");
    }
    const subscriptions = await prisma_1.db.orm.public.Subscription.where({ userId, tierId }).all();
    const now = Date.now();
    const alreadyActive = subscriptions.some((subscription) => {
        if (subscription.status !== "Active")
            return false;
        return !subscription.expiresAt || new Date(subscription.expiresAt).getTime() > now;
    });
    if (alreadyActive) {
        throw new http_1.HttpError(409, "You already have an active membership for this tier");
    }
    const settings = await (0, helpers_1.getSettings)();
    const baseAmount = new bignumber_js_1.default(String(tier.price));
    const platformFee = baseAmount
        .multipliedBy(Number(settings.platformFeePercent) || 0)
        .dividedBy(100)
        .decimalPlaces(2, bignumber_js_1.default.ROUND_HALF_UP);
    const totalAmount = baseAmount.plus(platformFee).decimalPlaces(2, bignumber_js_1.default.ROUND_HALF_UP);
    const amountPaisa = totalAmount.multipliedBy(100).integerValue(bignumber_js_1.default.ROUND_HALF_UP).toNumber();
    if (!Number.isSafeInteger(amountPaisa) || amountPaisa < 1000) {
        throw new http_1.HttpError(400, "Khalti requires a payment of at least NPR 10");
    }
    const orderId = `cf-${(0, node_crypto_1.randomUUID)()}`;
    const payment = await prisma_1.db.orm.public.Payment.create({
        userId,
        creatorId: creator.id,
        tierId: tier.id,
        provider: "KHALTI",
        purchaseOrderId: orderId,
        amount: totalAmount,
        amountPaisa,
        grossAmount: totalAmount.toNumber(),
        platformFee: platformFee.toNumber(),
        netAmount: baseAmount.toNumber(),
        status: "Pending",
    });
    try {
        const supporter = await prisma_1.db.orm.public.User.where({ id: userId }).first();
        const response = await khaltiPost("/epayment/initiate/", {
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
            throw new http_1.HttpError(502, "Khalti returned an incomplete payment response");
        }
        const paymentUrl = new URL(response.payment_url);
        if (paymentUrl.protocol !== "https:" || !paymentUrl.hostname.endsWith(".khalti.com")) {
            throw new http_1.HttpError(502, "Khalti returned an invalid payment URL");
        }
        await prisma_1.db.orm.public.Payment.where({ id: payment.id }).updateFirst({
            pidx: response.pidx,
            updatedAt: new Date(),
        });
        return { paymentUrl: paymentUrl.toString(), pidx: response.pidx, paymentId: payment.id };
    }
    catch (error) {
        await prisma_1.db.orm.public.Payment.where({ id: payment.id }).updateFirst({
            status: "Failed",
            updatedAt: new Date(),
        });
        throw error;
    }
}
async function verifyMembershipPayment(userId, pidx) {
    const payment = await prisma_1.db.orm.public.Payment.where({ pidx }).first();
    if (!payment || payment.provider !== "KHALTI") {
        throw new http_1.HttpError(404, "Payment not found");
    }
    if (payment.userId !== userId)
        throw new http_1.HttpError(403, "This payment does not belong to you");
    if (payment.status === "Successful") {
        const subscription = await prisma_1.db.orm.public.Subscription.where({ paymentId: payment.id }).first();
        return { status: "Successful", successful: true, subscription };
    }
    const lookup = await khaltiPost("/epayment/lookup/", { pidx });
    if (lookup.pidx !== payment.pidx) {
        throw new http_1.HttpError(502, "Khalti returned a mismatched payment identifier");
    }
    if (lookup.status !== "Completed") {
        const status = paymentStatusForProvider(lookup.status);
        if (status !== "Pending") {
            await prisma_1.db.orm.public.Payment.where({ id: payment.id }).updateFirst({
                status,
                transactionId: lookup.transaction_id ?? null,
                updatedAt: new Date(),
            });
        }
        return { status, successful: false };
    }
    if (lookup.total_amount !== payment.amountPaisa) {
        await prisma_1.db.orm.public.Payment.where({ id: payment.id }).updateFirst({
            status: "Failed",
            transactionId: lookup.transaction_id ?? null,
            updatedAt: new Date(),
        });
        throw new http_1.HttpError(409, "Verified payment amount did not match the order");
    }
    try {
        const subscription = await prisma_1.db.transaction(async (tx) => {
            const current = await tx.orm.public.Payment.where({ id: payment.id }).first();
            if (!current)
                throw new http_1.HttpError(404, "Payment not found");
            if (current.status === "Successful") {
                return await tx.orm.public.Subscription.where({ paymentId: current.id }).first();
            }
            const currentTier = await tx.orm.public.MembershipTier.where({ id: current.tierId }).first();
            if (!currentTier || currentTier.creatorId !== current.creatorId) {
                throw new http_1.HttpError(409, "Membership tier no longer matches this payment");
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
    }
    catch (error) {
        // A unique paymentId on Subscription makes concurrent verification idempotent.
        const refreshed = await prisma_1.db.orm.public.Payment.where({ id: payment.id }).first();
        if (refreshed?.status === "Successful") {
            const subscription = await prisma_1.db.orm.public.Subscription.where({ paymentId: payment.id }).first();
            return { status: "Successful", successful: true, subscription };
        }
        throw error;
    }
}
