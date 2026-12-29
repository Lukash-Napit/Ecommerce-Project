import { db } from "../lib/prisma";

export type CreatorProfileInput = {
  displayName?: string;
  username?: string;
  bio?: string | null;
  profileImage?: string | null;
  coverImage?: string | null;
  socialLinks?: Record<string, string> | null;
};

export async function createCreatorProfile(
  userId: string,
  input: CreatorProfileInput & { displayName: string; username: string }
) {
  const existingProfile = await db.orm.public.CreatorProfile.where({ userId }).first();
  if (existingProfile) return { conflict: "profile" as const };

  const existingUsername = await db.orm.public.CreatorProfile.where({
    username: input.username,
  }).first();
  if (existingUsername) return { conflict: "username" as const };

  const profile = await db.orm.public.CreatorProfile.create({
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

export async function getCreatorProfileByUserId(userId: string) {
  return db.orm.public.CreatorProfile.where({ userId }).first();
}

export async function getPublicCreatorProfile(username: string) {
  return db.orm.public.CreatorProfile.where({ username, status: "Verified" }).first();
}

export async function updateCreatorProfile(
  userId: string,
  input: CreatorProfileInput
) {
  const profile = await db.orm.public.CreatorProfile.where({ userId }).first();
  if (!profile) return { missing: true as const };

  if (input.username && input.username !== profile.username) {
    const existingUsername = await db.orm.public.CreatorProfile.where({
      username: input.username,
    }).first();
    if (existingUsername) return { conflict: true as const };
  }

  const changes: Record<string, unknown> = Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined)
  );
  changes.updatedAt = new Date();
  await db.orm.public.CreatorProfile.where({ userId }).updateFirst(changes as any);
  return { profile: await db.orm.public.CreatorProfile.where({ userId }).first() };
}
