# AheadTerra Public Media Worker

This is a standalone Cloudflare Worker for public media delivery. It does not contain CMS application code and it never accepts a caller-supplied R2 key or bucket.

## Mapping

CMS uploads are stored beneath:

```text
aheadterra/media/public/
```

Requests map the exact decoded public-relative path beneath the fixed prefix:

```text
/photo.png -> aheadterra/media/public/photo.png
/travel/Ganesha.png -> aheadterra/media/public/travel/Ganesha.png
```

Nested path segments are supported without basename or R2 listing fallback.

## Prerequisites

1. Install Node.js and Wrangler.
2. Have Cloudflare access to the account that owns bucket `aheadterra-media`.
3. The DNS custom-domain routing step is left for the operator; this repository does not change DNS.

## Install and test

```powershell
cd workers/aheadterra-public-media
npm install
npm test
npx wrangler dev
```

## Configure

`wrangler.toml` binds `MEDIA_BUCKET` to `aheadterra-media` and declares the custom domain `media.aheadterra.com`. No R2 credentials are stored in this project.

Cloudflare supplies the R2 binding credentials internally. A user with permission to deploy the Worker must configure the account and bucket in their Wrangler environment.

## Deploy manually

```powershell
npx wrangler deploy
```

Deployment is intentionally not performed by this repository setup.

## Security behavior

- GET and HEAD only.
- Public objects only under `aheadterra/media/public/`.
- Private paths and alternate prefixes are rejected.
- Encoded traversal, backslashes and control characters are rejected.
- Missing objects return 404.
- Unsupported methods return 405.
- The `MEDIA_BUCKET` binding is read with `get`/`head` only.

## Deployment assumption

The Worker maps the requested nested public-relative path exactly beneath `aheadterra/media/public/`. It does not search R2 or infer a filename from another prefix. Verify the production object layout and desired URL namespace before DNS cutover.
