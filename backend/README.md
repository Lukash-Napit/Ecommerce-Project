# CraftFund backend

## Khalti sandbox setup

This project uses Khalti Web Checkout (KPG-2). Create a merchant account in the [Khalti developer portal](https://develop-admin.khalti.com/), then copy its sandbox `live_secret_key` into `backend/.env` as `KHALTI_SECRET_KEY`. The key is used only by the backend and must not be added to frontend environment variables or committed to source control.

Copy `.env.example` to `.env` and fill in the existing database and JWT values along with the Khalti key. The defaults use the sandbox API and local app URLs:

| Variable | Purpose |
| --- | --- |
| `KHALTI_SECRET_KEY` | Sandbox merchant secret used for initiate and lookup requests |
| `KHALTI_BASE_URL` | Sandbox API root, `https://dev.khalti.com/api/v2` |
| `FRONTEND_URL` | React app base URL and payment return page, normally `http://localhost:5173` |
| `BACKEND_URL` | Local backend base URL, normally `http://localhost:5000` |
| `DATABASE_URL` | PostgreSQL connection string already used by the app |
| `JWT_SECRET` | Existing JWT signing secret |

For local development, `KHALTI_AUTO_SUCCESS=true` (the default outside production) completes checkout immediately and activates memberships without contacting Khalti. Set it to `false` to use Khalti sandbox. Auto-success is always disabled when `NODE_ENV=production`, where a valid Khalti key and provider verification are required. The payment service never returns or logs the secret.

## Database migration

The additive migration is `prisma/migrations/20261229000000_khalti_one_time_memberships/migration.sql`. It keeps existing payments as `Legacy`, backfills their new amount fields from `grossAmount`, and leaves provider identifiers null for those historical rows. New payment rows use `KHALTI` and store the internal order ID, pidx, tier, exact NPR decimal, paisa amount, provider transaction ID, and completion time.

Subscription start and expiry dates are nullable so existing records retain their current behavior. New verified memberships receive a one month interval. A nullable unique `paymentId` on subscriptions makes repeated or concurrent verification unable to activate the same payment twice.

The migration has been applied to the configured database. For another database, first review the SQL file, then apply it exactly once from PowerShell after setting `DATABASE_URL` in that shell:

```powershell
cd backend
npm run prisma:emit
psql "$env:DATABASE_URL" -v ON_ERROR_STOP=1 -f .\prisma\migrations\20261229000000_khalti_one_time_memberships\migration.sql
```

The migration is transactional and preserves existing payment and subscription rows. Do not run it again after it succeeds, and do not use `prisma migrate reset`.

## Payment flow

1. The supporter sends `POST /api/payments/initialize` with a `tierId` and a bearer JWT.
2. The server reads the tier and supporter from PostgreSQL, calculates the total using the stored tier price and current platform fee, saves a pending payment, and calls Khalti's `/epayment/initiate/` endpoint.
3. The browser is redirected to the returned Khalti `paymentUrl`.
4. Khalti returns the browser to `FRONTEND_URL/payment/result` with a `pidx` query parameter.
5. The result page calls the authenticated `GET /api/payments/verify?pidx=...` endpoint. The server calls Khalti `/epayment/lookup/`, checks the pidx and paisa amount, and only accepts status `Completed`.
6. A successful lookup creates one active subscription and marks the payment successful in one database transaction. Memberships last one month and do not renew automatically.

Browser callback status and amount parameters are not trusted. Legacy direct subscription and cart checkout endpoints are disabled so they cannot grant membership access without Khalti verification.

## API endpoints

All payment endpoints require `Authorization: Bearer <supporter JWT>`.

### Initialize

`POST /api/payments/initialize`

```json
{
  "tierId": "selected_membership_tier_id"
}
```

Example response:

```json
{
  "paymentUrl": "https://test-pay.khalti.com/?pidx=...",
  "pidx": "...",
  "paymentId": "internal-payment-id"
}
```

### Verify

`GET /api/payments/verify?pidx=...`

Example successful response:

```json
{
  "status": "Successful",
  "successful": true,
  "subscription": {
    "id": "subscription-id",
    "status": "Active",
    "startsAt": "2026-12-29T00:00:00.000Z",
    "expiresAt": "2027-01-29T00:00:00.000Z"
  }
}
```

Non-completed provider states return `successful: false` and never activate access. Repeating verification for a successful pidx returns the same subscription.

### Payment history

`GET /api/payments/my-payments` returns only the authenticated supporter's history. The existing `GET /api/payments/me` path remains available for current frontend screens.

## Postman and browser testing

1. Start the backend and frontend in separate PowerShell windows. Sign in as a supporter and copy the JWT from browser local storage (`craftfund_token`) into Postman as a Bearer token.
2. Initialize with an active tier ID. Confirm the response has a Khalti payment URL and the database has a `Pending` KHALTI payment. Repeat with a nonexistent tier and an inactive tier; expect 404 and 409 respectively.
3. Call initialize without a token; expect 401. Try as a creator; expect 403. Try a creator's own tier using a supporter account that owns that creator profile; expect 400.
4. Add a conflicting `creatorId` or a manipulated `amount` to the initialize body; strict validation should return 400. Initialize with just a valid `tierId`; the server must calculate the price from PostgreSQL.
5. Complete a sandbox payment using Khalti's published test details: test IDs `9800000000` through `9800000005`, MPIN `1111`, and OTP `987654`. Confirm the browser returns to `/payment/result`, which calls verification.
6. Verify the same pidx twice. Both responses should be successful, and `GET /api/subscriptions/me` should contain only one matching subscription. Use a different supporter's token with that pidx; expect 403.
7. Cancel another sandbox payment, leave one pending, and let one expire if sandbox behavior permits. Verify each pidx and confirm none creates a subscription or reveals gated content. For any failed result, the protected content should remain locked.
8. Before payment completion, inspect a gated post; it should remain locked. After verified completion, check content for the paid creator at the purchased tier and at lower ranks. Check an equal or higher rank on another creator; it must remain locked. After the subscription expires, access should be locked again.
9. Test amount mismatch only using a controlled mocked Khalti lookup response in development. Do not alter a real provider transaction.
10. Check `GET /api/payments/my-payments` for only the authenticated supporter's history. The existing UI alias `GET /api/payments/me` should return the same data.

These Postman and browser scenarios have not been run against Khalti yet. The build and local backend startup were checked, but a real sandbox round trip requires the merchant sandbox secret in `backend/.env`.

Sandbox credentials and current status behavior are documented by [Khalti Web Checkout](https://docs.khalti.com/khalti-epayment/). A full provider round trip must be tested with a merchant secret before treating this integration as production ready.

## Common errors

- `Khalti payments are not configured on the server`: set `KHALTI_SECRET_KEY` in `backend/.env` and restart the backend.
- `Khalti could not process the payment request`: check that the secret belongs to the sandbox merchant and that the sandbox API URL is configured.
- `Payment not found`: the pidx does not match an internal payment record.
- `This payment does not belong to you`: sign in with the supporter account that initiated the payment.
- `Payment is still pending`: no access is granted; retry verification later.
- `Verified payment amount did not match the order`: the payment is not activated; investigate provider and internal transaction details.
