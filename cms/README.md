# AheadTerra CMS

Standalone Payload CMS 3 foundation for `cms.aheadterra.com`.

## Requirements

- Node.js `22.23.5+` or a supported newer Node 22/24 release
- Next.js `15.4.11` through the Payload-compatible 15.4 range
- React `18.2.0`
- A dedicated MongoDB database

## Setup

1. Copy `.env.example` to `.env.local`.
2. Set `DATABASE_URL` to a dedicated CMS database.
3. Set `PAYLOAD_SECRET` to a long random value.
4. Set `NEXT_PUBLIC_CMS_URL` to the local or production CMS URL.
5. Install and run:

   ```sh
   npm install
   npm run dev
   ```

Open `http://localhost:3100/admin` and create the first CMS administrator.

## Payload Access

The initial users collection accepts `useradmin` and `userexpert` roles. Collection access is administrator-only in this foundation phase. The existing public websites and Express APIs are unchanged.

Puck is intentionally not enabled in this phase.

## Public media recovery

Preserve the existing media record and its relationships when restoring a missing image. Verify the backup against the record's filename, dimensions, sizes and upload receipt, then restore only missing objects at the keys used by the record's public URLs. Verify each object and its public response after restoration; receipt keys alone may not match the record's current storage path.

The frontend's server-to-server CMS calls use the existing Vercel production alias because Cloudflare blocks those calls to the public CMS domain. These calls do not pass through Cloudflare's firewall; CMS and backend JWT authorization still apply. Browser-facing CMS calls continue to use the public domain.

The Print Store exposes the universal editor as its single edit entry point for authenticated useradmin users.

## Vercel

Create a separate Vercel project with the `cms` directory as the root directory. Configure:

- `DATABASE_URL`
- `PAYLOAD_SECRET`
- `NEXT_PUBLIC_CMS_URL=https://cms.aheadterra.com`

Do not use the public application's database credentials for CMS storage.

## YouTube OAuth for AI Video Studio

Configure these variables on the CMS Vercel project. `YOUTUBE_TOKEN_ENCRYPTION_KEY` must be a base64-encoded 32-byte value or a 64-character hexadecimal value.

- `YOUTUBE_GOOGLE_CLIENT_ID`
- `YOUTUBE_GOOGLE_CLIENT_SECRET`
- `YOUTUBE_OAUTH_REDIRECT_URI=https://cms.aheadterra.com/api/cms-auth/youtube/callback`
- `YOUTUBE_TOKEN_ENCRYPTION_KEY`
- `YOUTUBE_EXPECTED_CHANNEL_HANDLE=@himanshutiwari8855`
- `YOUTUBE_DEFAULT_PRIVACY=private`

Optional:

- `YOUTUBE_EXPECTED_CHANNEL_ID`
- `YOUTUBE_OAUTH_UI_REDIRECT_URL=https://aheadterra.com/admin/blog`

Register the exact authorized redirect URI above in the Google OAuth Web application client. The CMS requests `youtube.upload` and `youtube.readonly`, verifies the authenticated channel, and stores the refresh token encrypted with AES-256-GCM. Existing `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` values are accepted as OAuth client fallbacks; the `YOUTUBE_*` names are preferred. Existing `YOUTUBE_REFRESH_TOKEN` and `GOOGLE_REFRESH_TOKEN` values remain backward-compatible upload fallbacks.

OAuth routes:

- `GET /api/cms-auth/youtube/connect`
- `GET /api/cms-auth/youtube/callback`
- `GET /api/cms-auth/youtube/status`
- `POST /api/cms-auth/youtube/verify`

## Video Library migration

The `video-assets` collection is created by schema deployment without changing existing Posts or AI Video Jobs. Existing `Posts.videos[]` entries remain intact and render unchanged. Approved jobs are copied into the reusable library lazily when an administrator saves, embeds, or creates a draft video post. This avoids rewriting historical production records and never duplicates the R2 MP4.
