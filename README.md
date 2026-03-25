# Service Marketplace Monorepo

A monorepo containing:

- **frontend/** – Next.js application (React UI)
- **backend/** – Express + Mongoose API server

## Tech Stack

| Area     | Stack                                                             |
| -------- | ----------------------------------------------------------------- |
| Frontend | Next.js, React, Tailwind CSS (planned)                            |
| Backend  | Node.js, Express, Mongoose, JWT, bcryptjs (choose one bcrypt lib) |
| Testing  | Jest, Testing Library (frontend), Supertest (backend planned)     |
| Tooling  | npm workspaces, Concurrently                                      |

## Workspace Structure

```
root
├─ package.json (workspaces, shared scripts)
├─ frontend/
└─ backend/
```

## Scripts (Root)

| Script                 | Purpose                                               |
| ---------------------- | ----------------------------------------------------- |
| `npm run dev`          | Run backend and frontend together                     |
| `npm run dev:frontend` | Frontend only dev server                              |
| `npm run dev:backend`  | Backend only (nodemon)                                |
| `npm run lint`         | Run lint in all workspaces (after backend lint added) |
| `npm run test`         | Run tests in all workspaces                           |
| `npm run build`        | Build the frontend                                    |

## Initial Setup

```bash
npm install
```

## Running Development

```bash
npm run dev
```

Then visit: http://localhost:3000 (frontend). Backend default: http://localhost:3001 (if you set that port in code).

## Adding Backend Linting (Planned)

Will add ESLint config to backend so root `npm run lint` covers both projects.

## Testing Roadmap

- Frontend: already has Jest config.
- Backend: will add Jest + Supertest to test routes (e.g. auth endpoints).

## Formatting (Planned)

Prettier config to ensure consistent style.

## Commit Quality

Using Conventional Commits (e.g. `feat:`, `fix:`, `chore:`) is recommended.

## Environment Variables

Create a `.env` in backend for database connection and JWT secret.
Example:

```
MONGODB_URI=mongodb://localhost:27017/servicemarketplace
JWT_SECRET=change_me
PORT=3001

# SMTP (used for feedback + enquiries email)
FEEDBACK_SMTP_HOST=smtp.example.com
FEEDBACK_SMTP_PORT=587
FEEDBACK_SMTP_SECURE=false
FEEDBACK_SMTP_USER=you@example.com
FEEDBACK_SMTP_PASS=your_app_password
FEEDBACK_SMTP_FROM=you@example.com

# WhatsApp notifications for enquiries (optional)
# Choose one provider:
WHATSAPP_PROVIDER=twilio
WHATSAPP_NOTIFY_TO=9336254564

# Twilio WhatsApp
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886

# Meta WhatsApp Cloud API (alternative to Twilio)
META_WA_ACCESS_TOKEN=EAAG...
META_WA_PHONE_NUMBER_ID=123456789012345
```

(Do not commit real secrets.)

## Future Enhancements

- CI workflow (GitHub Actions) for lint + test.
- Docker setup for backend + Mongo.
- Shared TypeScript types package if needed.

## License

Add a license if you plan to open source.

# run from: c:\Users\Dell\Documents\ServiceMarketplace

git pull --rebase origin main
git add .github/workflows/ci-deploy.yml
git commit -m "chore(ci): submit sitemap via domain property"
git push origin main
