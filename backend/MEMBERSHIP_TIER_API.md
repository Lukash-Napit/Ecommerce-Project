# Membership Tier API

Membership tiers extend the existing `MembershipTier` model and remain related to the existing creator and subscription records. Prices are PostgreSQL `DECIMAL(10,2)` values and are returned as two-decimal strings to preserve precision. Currency continues to come from platform settings; the tier module does not hardcode a currency. `MONTHLY` is the currently supported billing interval.

## Access and endpoints

Use `Authorization: Bearer <token>` for creator management endpoints. The token must carry the existing `CREATOR` role. Public listing is unauthenticated and only returns active tiers of verified creators.

| Method | Path | Access | Result |
| --- | --- | --- | --- |
| POST | `/api/creators/me/tiers` | Creator | Create a tier; HTTP 201 |
| GET | `/api/creators/:creatorId/tiers` | Public | List active tiers by creator profile ID |
| GET | `/api/creators/me/tiers` | Creator | List the current creator’s active and inactive tiers |
| PUT | `/api/creators/me/tiers/:tierId` | Creator | Update fields on a tier the creator owns |
| DELETE | `/api/creators/me/tiers/:tierId` | Creator | Deactivate the owned tier and preserve history |

## Create request

```json
{
  "name": "Pro",
  "description": "Access to exclusive tutorials and resources.",
  "price": 599,
  "billingInterval": "MONTHLY",
  "benefits": [
    "Access to Pro posts",
    "Exclusive tutorials",
    "Community access"
  ]
}
```

The response is `{ "message": "Membership tier created successfully", "data": { ... } }`. `price` is serialized as a decimal string such as `"599.00"`.

## Update and deactivation

PUT accepts any non-empty subset of `name`, `description`, `price`, `billingInterval`, `benefits`, and `isActive`. Send `description: null` to clear it. `creatorId` and other unknown fields are rejected. Names are unique per creator. Prices must be finite, greater than zero, and have no more than two fractional digits. Benefit strings must be non-empty, with at most 25 benefits.

DELETE deactivates the tier and reports the number of active subscriptions. The row is retained even when no active subscriptions exist, so cancelled subscription history and relations remain intact. Deactivated tiers are omitted from public lists and rejected by the subscription creation endpoint. A creator may reactivate a tier with PUT `{ "isActive": true }`.

Changing a tier’s price affects later subscription creation only. The current subscription flow records a payment at subscription time; the tier update does not rewrite existing payment records. Recurring billing lifecycle behavior remains outside this module.

## Errors

Errors use `{ "message": "..." }`. Invalid bodies return 400; missing or invalid tokens return 401; non-creator access returns 403; missing creators or tiers return 404; duplicate names or an inactive subscription target return 409; unexpected errors return 500.

## Postman checks

Create a `CREATOR` user and a verified creator profile, then use its JWT for management requests. Check Basic, Pro, and Premium creation; duplicate names; invalid and over-precision prices; public and own tier lists; description and price edits; and an update using another creator’s tier ID. To verify deletion behavior, create an active subscription and delete its tier, then verify it is inactive while the subscription remains. Also try requests without a token and with a `SUPPORTER` token. These Postman checks have not been executed here.

## Migration

Apply `prisma/migrations/20261228010000_membership_tier_management_fields/migration.sql` after the existing CreatorProfile migration. It adds description, billing interval, and timestamps; converts existing prices to two-decimal numeric values; and creates creator/name uniqueness and active lookup indexes. Existing duplicate tier names for one creator would prevent the unique index from being created, so check for those before applying the migration. Regenerate the Prisma contract after schema edits with `npm run prisma:emit`.
