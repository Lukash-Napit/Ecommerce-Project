"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCreatorProfile = createCreatorProfile;
exports.getCreatorProfileByUserId = getCreatorProfileByUserId;
exports.getPublicCreatorProfile = getPublicCreatorProfile;
exports.updateCreatorProfile = updateCreatorProfile;
const prisma_1 = require("../lib/prisma");
async function createCreatorProfile(userId, input) {
    const existingProfile = await prisma_1.db.orm.public.CreatorProfile.where({ userId }).first();
    if (existingProfile)
        return { conflict: "profile" };
    const existingUsername = await prisma_1.db.orm.public.CreatorProfile.where({
        username: input.username,
    }).first();
    if (existingUsername)
        return { conflict: "username" };
    const profile = await prisma_1.db.orm.public.CreatorProfile.create({
        userId,
        displayName: input.displayName,
        username: input.username,
        category: "General",
        bio: input.bio ?? null,
        profileImage: input.profileImage ?? null,
        coverImage: input.coverImage ?? null,
        socialLinks: input.socialLinks ?? null,
        updatedAt: new Date(),
    });
    return { profile };
}
async function getCreatorProfileByUserId(userId) {
    return prisma_1.db.orm.public.CreatorProfile.where({ userId }).first();
}
async function getPublicCreatorProfile(username) {
    return prisma_1.db.orm.public.CreatorProfile.where({ username, status: "Verified" }).first();
}
async function updateCreatorProfile(userId, input) {
    const profile = await prisma_1.db.orm.public.CreatorProfile.where({ userId }).first();
    if (!profile)
        return { missing: true };
    if (input.username && input.username !== profile.username) {
        const existingUsername = await prisma_1.db.orm.public.CreatorProfile.where({
            username: input.username,
        }).first();
        if (existingUsername)
            return { conflict: true };
    }
    const changes = Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined));
    changes.updatedAt = new Date();
    await prisma_1.db.orm.public.CreatorProfile.where({ userId }).updateFirst(changes);
    return { profile: await prisma_1.db.orm.public.CreatorProfile.where({ userId }).first() };
}
