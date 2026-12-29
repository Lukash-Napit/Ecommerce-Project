"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTier = createTier;
exports.getPublicTiers = getPublicTiers;
exports.getOwnTiers = getOwnTiers;
exports.updateTier = updateTier;
exports.deleteTier = deleteTier;
const membership_tier_service_1 = require("../services/membership-tier.service");
function userId(req) {
    return req.auth.userId;
}
function serializeTier(tier) {
    if (!tier)
        return tier;
    return { ...tier, price: tier.price.toFixed(2) };
}
function isUniqueConstraintError(error) {
    if (!error || typeof error !== "object")
        return false;
    const code = "code" in error ? String(error.code) : "";
    return code === "P2002" || code === "23505";
}
async function createTier(req, res) {
    try {
        const result = await (0, membership_tier_service_1.createMembershipTier)(userId(req), req.body);
        if ("missingCreator" in result) {
            return res.status(404).json({ message: "Creator profile not found" });
        }
        if ("conflict" in result) {
            return res.status(409).json({ message: "A tier with this name already exists" });
        }
        return res.status(201).json({ message: "Membership tier created successfully", data: serializeTier(result.tier) });
    }
    catch (error) {
        if (isUniqueConstraintError(error)) {
            return res.status(409).json({ message: "A tier with this name already exists" });
        }
        console.error("Failed to create membership tier", error);
        return res.status(500).json({ message: "Failed to create membership tier" });
    }
}
async function getPublicTiers(req, res) {
    try {
        const result = await (0, membership_tier_service_1.getPublicMembershipTiers)(String(req.params.creatorId));
        if ("missingCreator" in result) {
            return res.status(404).json({ message: "Creator not found" });
        }
        return res.json({ data: result.tiers.map(serializeTier) });
    }
    catch (error) {
        console.error("Failed to load public membership tiers", error);
        return res.status(500).json({ message: "Failed to load membership tiers" });
    }
}
async function getOwnTiers(req, res) {
    try {
        const result = await (0, membership_tier_service_1.getOwnMembershipTiers)(userId(req));
        if ("missingCreator" in result) {
            return res.status(404).json({ message: "Creator profile not found" });
        }
        return res.json({ data: result.tiers.map(serializeTier) });
    }
    catch (error) {
        console.error("Failed to load creator membership tiers", error);
        return res.status(500).json({ message: "Failed to load membership tiers" });
    }
}
async function updateTier(req, res) {
    try {
        const result = await (0, membership_tier_service_1.updateMembershipTier)(userId(req), String(req.params.tierId), req.body);
        if ("missingCreator" in result) {
            return res.status(404).json({ message: "Creator profile not found" });
        }
        if ("missingTier" in result) {
            return res.status(404).json({ message: "Membership tier not found" });
        }
        if ("conflict" in result) {
            return res.status(409).json({ message: "A tier with this name already exists" });
        }
        return res.json({ message: "Membership tier updated successfully", data: serializeTier(result.tier) });
    }
    catch (error) {
        if (isUniqueConstraintError(error)) {
            return res.status(409).json({ message: "A tier with this name already exists" });
        }
        console.error("Failed to update membership tier", error);
        return res.status(500).json({ message: "Failed to update membership tier" });
    }
}
async function deleteTier(req, res) {
    try {
        const result = await (0, membership_tier_service_1.deactivateMembershipTier)(userId(req), String(req.params.tierId));
        if ("missingCreator" in result) {
            return res.status(404).json({ message: "Creator profile not found" });
        }
        if ("missingTier" in result) {
            return res.status(404).json({ message: "Membership tier not found" });
        }
        return res.json({
            message: "Membership tier deactivated; subscription history was preserved",
            activeSubscriptionCount: result.activeSubscriptionCount,
            data: serializeTier(result.tier),
        });
    }
    catch (error) {
        console.error("Failed to deactivate membership tier", error);
        return res.status(500).json({ message: "Failed to deactivate membership tier" });
    }
}
