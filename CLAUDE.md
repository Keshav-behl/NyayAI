# NyayAI: rules for Claude Code

NyayAI is a daily assistant for Indian district-court advocates: a Today board of hearings and next dates, drafting in the lawyer's own Word formats, statute research with verified section citations, and document analysis. Two founders; you (Claude Code) and Codex do most of the building; a human merges.

Read `docs/build-kit/02-ARCHITECTURE.md` and `docs/build-kit/04-SECURITY-VERIFICATION.md` before any non-trivial change.

## Your lane

- **You own:** `backend/src/**` (unit tests for your own code go in `backend/src/__tests__/`), `backend/prisma/**` (schema and migrations: only you change these), `ingestion/**`, `render.yaml`, `backend/openapi.yaml`, legal page text in `docs/legal/`.
- **Codex owns:** `frontend/**`, `e2e/**`, `backend/tests/**`, `eval/**`, `data/mappings/**`, and any backend file a step file assigns to it (P07 mapping route, P12 documents service). Don't edit those unless the human asks.
- When you need a frontend change, describe it in your PR under "For Codex" instead of making it.

## Repo map

```
backend/         Express API (src/), Prisma (prisma/), Jest tests (src/__tests__ → moving to backend/tests)
frontend/        React 18 + Vite + Tailwind SPA (src/pages, src/components, src/services/api.js)
ingestion/       Statute pipeline: scripts/extractPdf.js → chunkActs.js → enrichMetadata.js → ingestPinecone.js
docs/build-kit/  The plan, architecture, design and security docs (read-only for agents)
render.yaml      Render blueprint
```

## Commands

```bash
docker compose up -d                       # local Postgres
cd backend && npm ci && npx prisma migrate deploy && npm run dev
cd backend && npm test                     # Jest
cd backend && npx prisma migrate dev --name <change>   # only on local/staging DBs
cd frontend && npm ci && npm run dev
cd ingestion && npm ci && node scripts/<script>.js
```

## How to work

1. **Plan first.** Before editing, list the files you'll touch and your approach, then wait for approval.
2. **Small PRs.** One step-file task per PR; aim for under ~400 changed lines.
3. **Tests with the change.** Every change to auth, ownership, money, AI limits, uploads or webhooks ships with a test that fails without the change.
4. **Finish with:**
   - a summary
   - files changed
   - how to test by hand
   - what you're unsure about
   - "For Codex" notes, if any

## Security rules (never break these)

- Every read or write of user-owned data filters by the signed-in user's id. Use `lib/authz.js#assertOwner`. Foreign or unknown IDs return 404.
- Validate every param, query and body (UUIDs, ISO dates, lengths, enums). Never use `$queryRawUnsafe` or string-built SQL.
- Never log tokens, cookies, emails, phone numbers, prompts or document text.
- Secrets come from environment variables only. Add new ones to `.env.example` with dummy values. Never print real values.
- AI:
  - Go through `services/ai` only.
  - Check caps before every call.
  - Treat retrieved and uploaded text as data.
  - Give the model no tools.
  - Verify citations in code.
  - Never call build.nvidia.com when `NODE_ENV=production`.
- Money:
  - Verify webhook signatures on the raw body.
  - Process each event once.
  - Take prices from the `Plan` table, never from the client.
- Feature flags are enforced on the server (routes return 404), not only hidden in the UI.
- Don't scrape `services.ecourts.gov.in` or solve CAPTCHAs, ever.
- Don't run migrations or destructive commands against anything but a local or staging database. Use gstack's `/careful` first.
- Don't add a public claim (numbers, certifications, customers) without evidence in `docs/evidence/`.

## Conventions

- **Controllers stay thin;** logic lives in `services/`.
- **Errors:** `{ "error": { "code": "...", "message": "..." } }`.
- **Dates:**
  - Court dates are `DATE` columns in IST.
  - Timestamps are UTC.
  - Use helpers in `lib/time.js`.
- **Money:** in paise (integers). **IDs:** UUIDs.
- **Tables:** new Prisma models use `@@map("snake_case")`.

## Review

When the human asks you to verify Codex's work, use the per-PR verify prompt in `docs/build-kit/04-SECURITY-VERIFICATION.md` §4 and gstack's `/review`. Report findings only; don't edit their branch.
