"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createProfile = createProfile;
exports.getOwnProfile = getOwnProfile;
exports.getPublicProfile = getPublicProfile;
exports.updateProfile = updateProfile;
const creator_profile_service_1 = require("../services/creator-profile.service");
function authenticatedUserId(req) {
    return req.auth.userId;
}
function isUniqueConstraintError(error) {
    if (!error || typeof error !== "object")
        return false;
    const code = "code" in error ? String(error.code) : "";
    return code === "P2002" || code === "23505";
}
async function createProfile(req, res) {
    try {
        const result = await (0, creator_profile_service_1.createCreatorProfile)(authenticatedUserId(req), req.body);
        if ("conflict" in result) {
            return res.status(409).json({
                message: result.conflict === "profile"
                    ? "Creator profile already exists"
                    : "Username is already taken",
            });
        }
        return res.status(201).json({ message: "Creator profile created successfully", data: result.profile });
    }
    catch (error) {
        if (isUniqueConstraintError(error)) {
            return res.status(409).json({ message: "Creator profile or username already exists" });
        }
        console.error("Failed to create creator profile", error);
        return res.status(500).json({ message: "Failed to create creator profile" });
    }
}
async function getOwnProfile(req, res) {
    try {
        const profile = await (0, creator_profile_service_1.getCreatorProfileByUserId)(authenticatedUserId(req));
        if (!profile)
            return res.status(404).json({ message: "Creator profile not found" });
        return res.json({ data: profile });
    }
    catch (error) {
        console.error("Failed to load creator profile", error);
        return res.status(500).json({ message: "Failed to load creator profile" });
    }
}
async function getPublicProfile(req, res) {
    try {
        const profile = await (0, creator_profile_service_1.getPublicCreatorProfile)(String(req.params.username));
        if (!profile)
            return res.status(404).json({ message: "Creator not found" });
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
    }
    catch (error) {
        console.error("Failed to load public creator profile", error);
        return res.status(500).json({ message: "Failed to load creator profile" });
    }
}
async function updateProfile(req, res) {
    try {
        const result = await (0, creator_profile_service_1.updateCreatorProfile)(authenticatedUserId(req), req.body);
        if ("missing" in result)
            return res.status(404).json({ message: "Creator profile not found" });
        if ("conflict" in result)
            return res.status(409).json({ message: "Username is already taken" });
        return res.json({ message: "Creator profile updated successfully", data: result.profile });
    }
    catch (error) {
        if (isUniqueConstraintError(error)) {
            return res.status(409).json({ message: "Username is already taken" });
        }
        console.error("Failed to update creator profile", error);
        return res.status(500).json({ message: "Failed to update creator profile" });
    }
}
