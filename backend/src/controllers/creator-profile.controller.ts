import { Request, Response } from "express";
import {
  createCreatorProfile,
  getCreatorProfileByUserId,
  getPublicCreatorProfile,
  updateCreatorProfile,
} from "../services/creator-profile.service";

function authenticatedUserId(req: Request) {
  return (req as any).auth.userId as string;
}

function isUniqueConstraintError(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String((error as { code: unknown }).code) : "";
  return code === "P2002" || code === "23505";
}

export async function createProfile(req: Request, res: Response) {
  try {
    const result = await createCreatorProfile(authenticatedUserId(req), req.body);
    if ("conflict" in result) {
      return res.status(409).json({
        message:
          result.conflict === "profile"
            ? "Creator profile already exists"
            : "Username is already taken",
      });
    }
    return res.status(201).json({ message: "Creator profile created successfully", data: result.profile });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({ message: "Creator profile or username already exists" });
    }
    console.error("Failed to create creator profile", error);
    return res.status(500).json({ message: "Failed to create creator profile" });
  }
}

export async function getOwnProfile(req: Request, res: Response) {
  try {
    const profile = await getCreatorProfileByUserId(authenticatedUserId(req));
    if (!profile) return res.status(404).json({ message: "Creator profile not found" });
    return res.json({ data: profile });
  } catch (error) {
    console.error("Failed to load creator profile", error);
    return res.status(500).json({ message: "Failed to load creator profile" });
  }
}

export async function getPublicProfile(req: Request, res: Response) {
  try {
    const profile = await getPublicCreatorProfile(String(req.params.username));
    if (!profile) return res.status(404).json({ message: "Creator not found" });

    return res.json({
      data: {
        displayName: profile.displayName,
        username: profile.username,
        bio: profile.bio,
        profileImage: profile.profileImage,
        coverImage: profile.coverImage,
        socialLinks: profile.socialLinks,
        createdAt: profile.createdAt,
      },
    });
  } catch (error) {
    console.error("Failed to load public creator profile", error);
    return res.status(500).json({ message: "Failed to load creator profile" });
  }
}

export async function updateProfile(req: Request, res: Response) {
  try {
    const result = await updateCreatorProfile(authenticatedUserId(req), req.body);
    if ("missing" in result) return res.status(404).json({ message: "Creator profile not found" });
    if ("conflict" in result) return res.status(409).json({ message: "Username is already taken" });
    return res.json({ message: "Creator profile updated successfully", data: result.profile });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({ message: "Username is already taken" });
    }
    console.error("Failed to update creator profile", error);
    return res.status(500).json({ message: "Failed to update creator profile" });
  }
}
