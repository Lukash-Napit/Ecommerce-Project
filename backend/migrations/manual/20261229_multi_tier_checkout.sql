-- Required once after deploying multi-membership checkout.
-- Payment.pidx now identifies one Khalti transaction that may include several
-- tier-level Payment records, so it must be a regular (non-unique) index.
DROP INDEX IF EXISTS public."Payment_pidx_key";
CREATE INDEX IF NOT EXISTS "Payment_pidx_idx" ON public."Payment" ("pidx");
