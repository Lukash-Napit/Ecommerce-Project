import { Request, Response } from "express";
import {
  createMembershipTier,
  deactivateMembershipTier,
  getOwnMembershipTiers,
  getPublicMembershipTiers,
  MembershipTierInput,
  updateMembershipTier,
} from "../services/membership-tier.service";

function userId(req: Request) {
  return (req as any).auth.userId as string;
}

function serializeTier(tier: any) {
  if (!tier) return tier;
  return { ...tier, price: tier.price.toFixed(2) };
}

function isUniqueConstraintError(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String((error as { code: unknown }).code) : "";
  return code === "P2002" || code === "23505";
}

export async function createTier(req: Request, res: Response) {
  try {
    const result = await createMembershipTier(userId(req), req.body);
    if ("missingCreator" in result) {
      return res.status(404).json({ message: "Creator profile not found" });
    }
    if ("conflict" in result) {
      return res.status(409).json({ message: "A tier with this name already exists" });
    }
    return res.status(201).json({ message: "Membership tier created successfully", data: serializeTier(result.tier) });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({ message: "A tier with this name already exists" });
    }
    console.error("Failed to create membership tier", error);
    return res.status(500).json({ message: "Failed to create membership tier" });
  }
}

export async function getPublicTiers(req: Request, res: Response) {
  try {
    const result = await getPublicMembershipTiers(String(req.params.creatorId));
    if ("missingCreator" in result) {
      return res.status(404).json({ message: "Creator not found" });
    }
    return res.json({ data: result.tiers.map(serializeTier) });
  } catch (error) {
    console.error("Failed to load public membership tiers", error);
    return res.status(500).json({ message: "Failed to load membership tiers" });
  }
}

export async function getOwnTiers(req: Request, res: Response) {
  try {
    const result = await getOwnMembershipTiers(userId(req));
    if ("missingCreator" in result) {
      return res.status(404).json({ message: "Creator profile not found" });
    }
    return res.json({ data: result.tiers.map(serializeTier) });
  } catch (error) {
    console.error("Failed to load creator membership tiers", error);
    return res.status(500).json({ message: "Failed to load membership tiers" });
  }
}

export async function updateTier(req: Request, res: Response) {
  try {
    const result = await updateMembershipTier(
      userId(req),
      String(req.params.tierId),
      req.body as MembershipTierInput
    );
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
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({ message: "A tier with this name already exists" });
    }
    console.error("Failed to update membership tier", error);
    return res.status(500).json({ message: "Failed to update membership tier" });
  }
}

export async function deleteTier(req: Request, res: Response) {
  try {
    const result = await deactivateMembershipTier(userId(req), String(req.params.tierId));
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
  } catch (error) {
    console.error("Failed to deactivate membership tier", error);
    return res.status(500).json({ message: "Failed to deactivate membership tier" });
  }
}
