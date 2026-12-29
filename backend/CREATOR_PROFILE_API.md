# Creator Profile API

The creator profile fields extend the existing `CreatorProfile` record. The existing one-profile-per-user relation remains enforced by unique `userId`; the creator-facing `username` is unique as well. `socialLinks` is stored as PostgreSQL JSONB. New profiles use the existing `Pending` moderation status and the existing required category is set to `General` until category editing is added.

## Authentication

Send the existing JWT as `Authorization: Bearer <token>`. Create, own-profile, and update endpoints require a token with role `CREATOR`. Public profile lookup is unauthenticated and returns only profiles with `Verified` status.

## Endpoints

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/creators/profile` | Creator | Create the authenticated creator's profile |
| GET | `/api/creators/:username` | Public | Read a verified public profile |
| GET | `/api/creators/me/profile` | Creator | Read the authenticated creator's profile |
| PUT | `/api/creators/me/profile` | Creator | Update supplied fields on the authenticated creator's profile |

`userId`, `id`, `status`, `category`, `followers`, and timestamps are not accepted as writable request fields. Unknown fields are rejected. Username uses letters, numbers, and underscores and must be 3–30 characters. Bio is limited to 2,000 characters; image and social URLs must be valid URLs.

## Create request

```json
{
  "displayName": "Manjit",
  "username": "manjitcreates",
  "bio": "Technology and programming tutorials.",
  "profileImage": "https://example.com/profile.jpg",
  "coverImage": "https://example.com/cover.jpg",
  "socialLinks": {
    "instagram": "https://instagram.com/example",
    "youtube": "https://youtube.com/example",
    "website": "https://example.com"
  }
}
```

Successful create returns HTTP 201 and `{ "message": "Creator profile created successfully", "data": { ... } }`. GET endpoints return HTTP 200 and `{ "data": { ... } }`; the public response includes display name, username, bio, images, links, and created date only. Update returns HTTP 200 with a message and updated profile data. Omitted update fields remain unchanged; nullable fields can be cleared with `null`.

Errors use `{ "message": "..." }`. Invalid input returns 400, missing/invalid token 401, non-creator role 403, missing profile 404, duplicate username or profile 409, and unexpected errors 500.

## Postman checks

Use the same API base URL and existing registered users. Create one `CREATOR` user and one `SUPPORTER` user. Set the creator token on the three protected requests. Check create success, duplicate username, duplicate profile, invalid username/URL, missing token, and supporter access. For public lookup, first mark a test profile `Verified` using the existing moderation flow; check both an existing and missing username without a token and verify the returned data has no email or password fields. Check own-profile success and missing-profile behavior. Update display name and username, then try another creator's username, invalid data, and a body containing `userId`; the latter must return 400. This project does not include an automated Postman collection, and these manual requests have not been executed here.

## Database migration

The migration `prisma/migrations/20261228000000_creator_profile_public_fields/migration.sql` adds the profile fields and backfills each existing profile username from its linked `User.username` before applying `NOT NULL` and the unique index. Apply it through the project's database migration workflow before deploying the API code. Regenerate the Prisma contract with `npm run prisma:emit` after schema edits.
