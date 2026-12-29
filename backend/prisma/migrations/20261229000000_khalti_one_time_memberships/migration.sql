BEGIN;

ALTER TYPE "PaymentStatus" ADD VALUE 'Cancelled';
ALTER TYPE "PaymentStatus" ADD VALUE 'Expired';
ALTER TYPE "PaymentStatus" ADD VALUE 'Refunded';

CREATE TYPE "PaymentProvider" AS ENUM ('Legacy', 'KHALTI');

ALTER TABLE "Payment"
  ADD COLUMN "tierId" TEXT,
  ADD COLUMN "provider" "PaymentProvider" NOT NULL DEFAULT 'Legacy',
  ADD COLUMN "pidx" TEXT,
  ADD COLUMN "purchaseOrderId" TEXT,
  ADD COLUMN "amount" DECIMAL(10, 2),
  ADD COLUMN "amountPaisa" INTEGER,
  ADD COLUMN "transactionId" TEXT,
  ADD COLUMN "completedAt" TIMESTAMP(3),
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "Payment"
SET "amount" = ROUND("grossAmount"::numeric, 2),
    "amountPaisa" = ROUND("grossAmount"::numeric * 100)::integer;

ALTER TABLE "Payment"
  ALTER COLUMN "amount" SET NOT NULL,
  ALTER COLUMN "amountPaisa" SET NOT NULL;

ALTER TABLE "Subscription"
  ADD COLUMN "startsAt" TIMESTAMP(3),
  ADD COLUMN "expiresAt" TIMESTAMP(3),
  ADD COLUMN "paymentId" TEXT;

CREATE UNIQUE INDEX "Payment_pidx_key" ON "Payment"("pidx");
CREATE UNIQUE INDEX "Payment_purchaseOrderId_key" ON "Payment"("purchaseOrderId");
CREATE INDEX "Payment_userId_createdAt_idx" ON "Payment"("userId", "createdAt");
CREATE INDEX "Payment_creatorId_createdAt_idx" ON "Payment"("creatorId", "createdAt");
CREATE INDEX "Payment_tierId_idx" ON "Payment"("tierId");
CREATE UNIQUE INDEX "Subscription_paymentId_key" ON "Subscription"("paymentId");

ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_tierId_fkey"
  FOREIGN KEY ("tierId") REFERENCES "MembershipTier"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Subscription"
  ADD CONSTRAINT "Subscription_paymentId_fkey"
  FOREIGN KEY ("paymentId") REFERENCES "Payment"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
