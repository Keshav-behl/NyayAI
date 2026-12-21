# NyayAI: rules for Codex

NyayAI is a daily assistant for Indian district-court advocates: a Today board of hearings and next dates, drafting in the lawyer's own Word formats, statute research with verified section citations, and document analysis. Two founders; you (Codex) and Claude Code do most of the building; a human merges.

Read `docs/build-kit/02-ARCHITECTURE.md`, `docs/build-kit/03-DESIGN.md` and `docs/build-kit/04-SECURITY-VERIFICATION.md` before any non-trivial change.

## Your lane

- **You own:**
  - `frontend/**`, `e2e/**` (Playwright), `backend/tests/**` (Jest + supertest), `eval/**` (accuracy test), `data/mappings/**` (IPC↔BNS etc.)
  - backend files a step file assigns to you: P07's mapping route; P12's `backend/src/services/documents/**` and the document controller
- **Claude Code owns:** the rest of `backend/src/**`, **all of `backend/prisma/**`** (you never change the schema or migrations; ask for schema changes in your PR under "For Claude Code"), `ingestion/**`, `render.yaml`, `backend/openapi.yaml`.
- The API contract is `backend/openapi.yaml`. Build the frontend against it; run the mock server with `npx @stoplight/prism-cli mock backend/openapi.yaml` until the real endpoint exists.

## Repo map

```
backend/         Express API (src/), Prisma (prisma/), tests (backend/tests)
frontend/        React 18 + Vite + Tailwind SPA (src/pages, src/components, src/services/api.js)
ingestion/       Statute pipeline (Claude Code's lane)
eval/            Accuracy test: questions, runner, reports
data/mappings/   Old-to-new section correspondence tables + their official sources
docs/build-kit/  The plan, architecture, design and security docs (read-only for agents)
```

## Commands

```bash
docker compose up -d                          # local Postgres
cd backend && npm ci && npx prisma migrate deploy && npm test
cd frontend && npm ci && npm run dev | npm run build | npm run lint | npm test
npx playwright test                           # from e2e/ once P04 adds it
node eval/run.js --target local               # from P08
```

## How to work

1. **Plan first.** List the files you'll touch and your approach, then wait for approval.
2. **Small PRs** (under ~400 changed lines where possible), one step-file task each.
3. **Frontend changes:** attach screenshots at 360×800 and 1440×900.
4. **Finish with:**
   - a summary
   - files changed
   - how to test by hand
   - what you're unsure about
   - "For Claude Code" notes, if any

## Rules (never break these)

- **Login tokens:**
  - The access token lives in memory only, never in localStorage or sessionStorage.
  - The refresh token is an httpOnly cookie the browser handles; send `X-Requested-With: nyayai` on refresh.
- No `dangerouslySetInnerHTML`, no `rehype-raw`. Render AI output with react-markdown without raw HTML.
- No personal data in analytics events or error reports (no names, emails, phones, matter titles, document text).
- Every number or claim on a public page needs evidence in `docs/evidence/`. If you can't find it, remove the claim.
- Respect feature flags: hide marketplace, organisations and citizen chat when `VITE_FEATURE_*` is false.
- **Tests you write must fail when the protection they test is removed.** Mutate the code locally to check, then revert.
- For the mapping data, use only official government sources; record the URL and page for every row; never fill rows from model memory.
- Never commit `.env` files or real keys; use test keys only.

## Review

When the human asks you to verify Claude Code's work, use the per-PR verify prompt in `docs/build-kit/04-SECURITY-VERIFICATION.md` §4 and gstack's `$review`. Report findings only; don't edit their branch.
