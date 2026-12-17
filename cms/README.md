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

## Vercel

Create a separate Vercel project with the `cms` directory as the root directory. Configure:

- `DATABASE_URL`
- `PAYLOAD_SECRET`
- `NEXT_PUBLIC_CMS_URL=https://cms.aheadterra.com`

Do not use the public application's database credentials for CMS storage.
