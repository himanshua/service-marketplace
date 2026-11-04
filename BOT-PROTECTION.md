# Bot protection setup

## Turnstile for public submissions

Public write requests are protected in two places:

- The browser fetch guard adds a fresh Turnstile token to matching public POST submissions.
- The Express API verifies that token with Cloudflare before a protected route can run. Verification checks the `public_submission` action and, when provided, the allowed hostname list. Missing/invalid tokens are rejected in production.

Configure these deployment environment variables before relying on the protection:

- **Vercel frontend project:** `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- **Render/backend service:** `TURNSTILE_SECRET_KEY`
- **Render/backend service (optional):** `TURNSTILE_ALLOWED_HOSTNAMES=aheadterra.com,www.aheadterra.com` (comma-separated; include any production hostnames used to submit forms)

Create a Cloudflare Turnstile widget for the production hostnames and use the matching site key and secret key. Keep the secret only in the backend environment; never put it in a `NEXT_PUBLIC_` variable. Redeploy both services after setting variables. Preview/local environments need their own permitted widget hostnames; backend verification is bypassed only in non-production when no secret is configured.

Protected API submissions include enquiries, feedback verification requests, print orders, CCTV installation requests, account signup and Google account exchange, paid tarot session creation, and public D1 Moon comments/replies. Payment provider callbacks, WhatsApp webhooks, authenticated/admin operations, and comment likes are not covered by this Turnstile middleware.

## Vercel Firewall (dashboard configuration)

Firewall policy is a Vercel project/domain setting, not a supported rule block in this repository's `vercel.json`. After selecting the correct Vercel project and production domain:

1. Open **Vercel Dashboard → Project → Security → Firewall** (the exact menu label can vary by dashboard version).
2. Enable Vercel's managed bot protection / bot filtering for the production domain.
3. Prefer a **challenge** action for suspicious or automated traffic, rather than challenging all requests. Keep verified search-engine bots allowed so indexing continues.
4. Add rate-limit rules for expensive public APIs (for example `/api/*`) and stricter limits for submission paths; avoid applying aggressive limits to static assets, sitemap, robots, or payment/webhook callbacks.
5. Review the Firewall events/logs after rollout and tune false positives. Do not block by user-agent text alone because it is easy to spoof and can match legitimate clients.

The repository currently serves the Next.js frontend from Vercel and the Express API from a separate backend host. Vercel Firewall protects only traffic that passes through Vercel; it will not protect direct requests to the separately hosted API. Turnstile verification and the API's existing rate limits cover those public write endpoints. For stronger API edge filtering, apply equivalent controls in the backend host's firewall or later proxy that API through a protected edge.
