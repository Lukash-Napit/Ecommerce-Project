CREATE TYPE "BillingInterval" AS ENUM ('MONTHLY');

ALTER TABLE "MembershipTier"
  ADD COLUMN "description" TEXT,
  ADD COLUMN "billingInterval" "BillingInterval" NOT NULL DEFAULT 'MONTHLY',
  ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ALTER COLUMN "price" TYPE DECIMAL(10, 2) USING ROUND("price"::numeric, 2);

ALTER TABLE "MembershipTier"
  ADD CONSTRAINT "MembershipTier_price_positive_check" CHECK ("price" > 0);

CREATE UNIQUE INDEX "MembershipTier_creatorId_name_key"
  ON "MembershipTier"("creatorId", "name");

CREATE INDEX "MembershipTier_creatorId_isActive_idx"
  ON "MembershipTier"("creatorId", "isActive");
