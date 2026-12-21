# P02 · Bring production back, safely

| | |
|---|---|
| **Day** | Sat 19 Dec (Day 2) |
| **Build** | Claude Code `cc/p02-render-config` (config and code) · **you** (Render dashboard) |
| **Verify** | Codex |
| **Your time** | ~3 h |
| **Cost** | $13/month: Starter web service $7 + Basic-256mb Postgres $6 |

## What happened (for the record)
- `render.yaml` put the API and the database on free plans.
- Render's free Postgres expired 30 days after it was created (around 7 Aug) and was deleted 14 days later, taking all users, conversations and bookings with it.
- The 10 Aug deploy failed because the build step runs `prisma migrate deploy`, which needs the database.
- Since then the API has crashed on every wake-up (Prisma P1001), with no alert.
- The Pinecone statute index is untouched.

## Before you start
- [ ] P01 merged.
- [ ] Decide the admin email and generate its password in your password manager.

---

## BUILD PROMPT (paste into Claude Code)

```
Task: make the Render setup production-safe. Branch: cc/p02-render-config.
Run gstack /careful before any command that touches a database. Plan first.

Context: production died because render.yaml put the web service and Postgres
on free plans; the free database expired and was deleted; the build step ran
`prisma migrate deploy` so deploys failed; backend/src/index.js exits on DB
failure and Render restarted it silently forever.

Do:
1. render.yaml:
   - databases[nyayai-postgres]: plan basic-256mb, postgresMajorVersion "16",
     region oregon, ipAllowList: [] (internal access only).
   - services[nyayai-backend]: plan starter, region oregon,
     buildCommand "npm ci && npx prisma generate",
     preDeployCommand "npx prisma migrate deploy", startCommand "npm start",
     healthCheckPath /health.
   - envVars: NODE_VERSION=22; keep DATABASE_URL fromDatabase and JWT_SECRET
     generateValue; add REFRESH_TOKEN_PEPPER (generateValue: true);
     FRONTEND_URL sync:false; FEATURE_MARKETPLACE, FEATURE_ORGS,
     FEATURE_CITIZEN_CHAT, FEATURE_COURT_DATA_API, FEATURE_GATEWAY_PAYMENTS all
     "false"; API keys stay sync:false; remove the NVIDIA_MODEL default (the AI
     setup moves to P05).
   - A commented-out static-site block for the frontend (enabled in P18).
2. backend/src/config/env.js: validate required variables with zod at start-up
   (DATABASE_URL, JWT_SECRET, REFRESH_TOKEN_PEPPER, FRONTEND_URL in
   production). On failure, print the NAMES of missing variables (never values)
   and exit(1).
3. backend/src/index.js: retry prisma.$connect() 5 times with backoff
   (1, 2, 4, 8, 16 s), one clear log line per attempt without the connection
   string; after the last failure exit(1) with
   "DATABASE UNREACHABLE: see RUNBOOK.md#database". Log and exit on
   unhandledRejection and uncaughtException.
4. backend/src/routes/health.js: GET /health → {"status":"ok"} only (liveness,
   used by Render). GET /health/ready → SELECT 1 with a 2 s timeout, 200
   {"db":"ok"} or 503 {"db":"down"}, nothing else (used by the uptime monitor).
   Remove environment and memory details.
5. backend/RUNBOOK.md: "Database unreachable" (symptoms, checks: Render DB
   status, plan, expiry; fix; who to call) and "Bad deploy: roll back".
6. Unit tests in backend/src/__tests__/: health responses; env validation
   failing with missing variables.

Touch only: render.yaml, backend/src/index.js, backend/src/routes/health.js,
backend/src/config/env.js, backend/RUNBOOK.md, backend/src/__tests__/*.
```

## VERIFY PROMPT (paste into Codex, on branch `cc/p02-render-config`)

```
Verify branch cc/p02-render-config. You did not write it.
1. render.yaml: no free plan on any production resource; migrations in
   preDeployCommand, not buildCommand; no secret values in the file; feature
   flags default "false".
2. Start the API with DATABASE_URL pointing at a stopped Postgres: it retries
   5 times and exits with the runbook message, never printing the URL.
3. /health returns only {"status":"ok"}; /health/ready returns 503 when the DB
   is down and 200 when up; neither reveals environment or memory.
4. NODE_ENV=production with a missing variable → refuses to start and names
   it (no values printed).
5. On an empty Postgres 16, `npx prisma migrate deploy` applies every
   migration cleanly.
Output: findings table, then APPROVE or BLOCK. Do not edit files.
```

---

## Your steps (Render dashboard)

1. Merge `cc/p02-render-config` after Codex approves.
2. Render → **Blueprints** → NyayAI → **Manual sync**. The preview should show:
   - a new database `nyayai-postgres` (Basic-256mb)
   - `nyayai-backend` moving to Starter

   Check the plans and the total ($13/month), then **Apply**. Render creates the database and links `DATABASE_URL` itself.
3. `nyayai-backend` → **Environment**: set `FRONTEND_URL=https://nyay-ai-delta.vercel.app`. The NVIDIA key stays until P05 replaces it, but it's no longer used in production after P05.
4. Wait for the deploy. The pre-deploy step runs the migrations; watch the logs for "Database connected".
5. `nyayai-backend` → **Shell** (available on paid plans):
   ```bash
   npm run create-admin          # use the email and password from your password manager
   npm run seed-ingestion-status
   ```
6. Open `https://nyayai-backend-iscw.onrender.com/health` and `/health/ready`: both should be 200.
7. **UptimeRobot** (free):
   - monitor `/health/ready` every 5 minutes
   - monitor `https://nyay-ai-delta.vercel.app`
   - alert by app push and email
   - **test it:** suspend the service for 6 minutes, confirm the alert reaches your phone, resume
8. Render → Account → **Notifications**: email on deploy failure.
9. Your old data (users, chats, bookings) is gone for good: Render deletes expired free databases after the grace period. Your Pinecone statute index is unaffected.

**Note on the frontend:** Vercel's free Hobby plan is for non-commercial use only. That's fine while the beta is unpaid; P18 moves the frontend before anyone pays.

## Done when
- [ ] `/health/ready` has been green for 24 hours, and the first request after idle is instant.
- [ ] The admin login works on the live site.
- [ ] A test alert reached your phone.
- [ ] A deploy-failure email is set up.

## Rollback
Render → `nyayai-backend` → **Deploys** → Rollback to the previous deploy. The database keeps its data either way, and paid plans include point-in-time recovery.
