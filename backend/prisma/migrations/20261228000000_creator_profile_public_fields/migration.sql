-- Existing creator usernames are backfilled from their linked User record.
ALTER TABLE "CreatorProfile"
  ADD COLUMN "username" TEXT,
  ADD COLUMN "profileImage" TEXT,
  ADD COLUMN "coverImage" TEXT,
  ADD COLUMN "socialLinks" JSONB,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "CreatorProfile" AS profile
SET "username" = account."username"
FROM "User" AS account
WHERE account."id" = profile."userId";

ALTER TABLE "CreatorProfile"
  ALTER COLUMN "username" SET NOT NULL;

CREATE UNIQUE INDEX "CreatorProfile_username_key"
  ON "CreatorProfile"("username");
