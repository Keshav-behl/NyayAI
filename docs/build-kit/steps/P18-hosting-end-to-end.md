# P18 · Hosting, end to end

| | |
|---|---|
| **Days** | Wed 30 Dec (Day 13) staging · Sun 3 Jan (Day 17) production domain and pipeline · Tue 12 Jan (Day 26) configuration audit |
| **Build** | **You** (dashboards, DNS) and Claude Code `cc/p18-hosting` (config) · Codex `cx/p18-smoke` (smoke tests) |
| **Verify** | Codex checks the config; Claude Code checks the smoke tests |
| **Your time** | ~8 h across the three days |

## Target setup

| Piece | Where | Plan | Address |
|---|---|---|---|
| Frontend | Render Static Site (free) | — | `app.<domain>` |
| API | Render web service `nyayai-backend` | Starter | `api.<domain>` |
| Database | Render Postgres | Basic-256mb | internal only |
| Cron jobs | Render (digest, spend, backups, daily email, deletion) | per-minute billing | — |
| Files | Cloudflare R2 | free tier | private |
| DNS | Cloudflare | free | `<domain>` |
| Staging | Render free web service + free Postgres + static site | free | `staging-app.<domain>`, `staging-api.<domain>` |

**Why the frontend moves off Vercel:** Vercel's Hobby plan is for non-commercial use, and commercial use needs Pro ($20 a month). Render static sites are free, and keeping everything on one provider makes cookies, domains and debugging simpler. If you'd rather stay on Vercel, upgrade to Pro before taking any payment and skip step 4 below.

**Domain:** search the trademark register first (see `06-DECISIONS-AND-RISKS.md`). The examples below use `nyayai.in`; use whatever you buy.

---

## Day 13: staging (you, with Claude Code)

**BUILD PROMPT (paste into Claude Code):**
```
Task: add a staging environment to render.yaml. Branch: cc/p18-hosting.
1. A second blueprint section (or a separate render.staging.yaml) for
   nyayai-backend-staging (free plan, auto-deploy from main), a free Postgres
   nyayai-postgres-staging, and nyayai-frontend-staging as a static site
   (build: cd frontend && npm ci && npm run build; publish: frontend/dist;
   rewrite /* → /index.html; headers below). Staging uses test keys only.
2. Static site headers (both environments):
   Content-Security-Policy: default-src 'self'; connect-src 'self'
     https://api.<domain> https://*.posthog.com https://*.ingest.sentry.io
     https://lumberjack.razorpay.com https://api.razorpay.com;
     script-src 'self' https://checkout.razorpay.com; frame-src
     https://api.razorpay.com https://checkout.razorpay.com; img-src 'self'
     data: https:; style-src 'self' 'unsafe-inline'; font-src 'self';
     frame-ancestors 'none'; base-uri 'self'
   Strict-Transport-Security: max-age=31536000; includeSubDomains
   X-Content-Type-Options: nosniff
   Referrer-Policy: strict-origin-when-cross-origin
   Permissions-Policy: camera=(), microphone=(), geolocation=()
   (Adjust the Razorpay and PostHog hosts to the exact ones their docs list;
   test checkout on staging.)
3. docs/build-kit/ENVIRONMENT.md: a table of every environment variable,
   which service needs it, staging and production values (secrets shown as
   "set in Render"), and who owns it.
```
**You:** apply the staging blueprint, set the staging environment variables, and confirm staging works end to end. The free staging database expires every 30 days; recreating it is a 10-minute task, and that's acceptable for staging only.

## Day 17: production domain and pipeline

**Your steps:**
1. Buy the domain. Move its DNS to Cloudflare (free plan).
2. Render → `nyayai-backend` → **Custom domains** → `api.nyayai.in`; add the CNAME in Cloudflare (DNS only, grey cloud, so Render's certificate works); wait for "Certificate issued".
3. Create the production static site from the blueprint → custom domain `app.nyayai.in`; same DNS steps.
4. Environment variables:
   - backend: `FRONTEND_URL=https://app.nyayai.in`
   - frontend: `VITE_API_URL=https://api.nyayai.in`
   - and set the frontend build variables in the static site (`VITE_*` flags, PostHog key, Sentry DSN)
5. Deploys: in Render, set production services to deploy from a `release` branch. You promote by opening a PR from `main` into `release` after staging smoke tests pass.
6. Redirect the old Vercel URL: in the Vercel project, add a redirect from `/*` to `https://app.nyayai.in/$1`, or delete the project once links are updated (README, WhatsApp messages, bar contacts).
7. Email: verify `nyayai.in` in Resend (SPF, DKIM and DMARC records in Cloudflare) so digests don't land in spam.

**BUILD PROMPT (paste into Claude Code):**
```
Task: production cookie and CORS settings for the custom domains. On
cc/p18-hosting:
- Refresh cookie: Domain not set (host-only on api.<domain>), Secure,
  httpOnly, SameSite=Strict, Path=/api/v1/auth. app. and api. are the same
  site, so SameSite=Strict still works; confirm with a test from
  https://app.<domain>.
- CORS allow-list from FRONTEND_URL only; credentials true; reject other
  origins.
- HSTS on the API.
- A release checklist script (npm run release:check) that verifies, against
  a given base URL: /health and /health/ready 200, security headers present,
  CORS rejects an unknown origin, no x-powered-by, TLS valid.
```

**BUILD PROMPT (paste into Codex):**
```
Task: Playwright smoke suite for staging and production. Branch:
cx/p18-smoke. Base URL from env.
Read-only checks on production; full flows only on staging:
signup (test user) → consent → add matter → add hearing for tomorrow →
appears in Tomorrow → record next date → draft from a starter template
(staging calls the real AI with the test account; at most 1 draft per run) →
export → ask a question that should hit BNS 103 → upload a small PDF →
analysis completes → billing page loads → logout.
On production: home, pricing and legal pages load with no console errors,
the security headers are present, login page renders, /health is 200.
Run nightly on staging and on demand against production.
```

## Day 26: production configuration audit (Claude Code, with you)

**Launch checklist.** Claude Code runs `npm run release:check` against production and walks through this list with you:
- [ ] All production services on paid plans; no free database anywhere in production.
- [ ] Point-in-time recovery on; the latest weekly backup is in R2; a restore drill passed (P16).
- [ ] Environment variables match `ENVIRONMENT.md`; no test keys in production; no live keys on staging.
- [ ] Feature flags: marketplace, orgs, citizen chat and court-data API are false; gateway payments true only if Razorpay is live.
- [ ] CORS, cookies, CSP, HSTS and the other headers verified by `release:check`.
- [ ] Uptime monitors on `app.`, `api./health/ready` and staging, with phone alerts tested.
- [ ] Sentry receiving both frontend and backend errors; spend alerts and the daily email arriving.
- [ ] Anthropic spend limit set; `AI_DAILY_BUDGET_INR` set.
- [ ] Legal pages linked in the footer; refund page live; the grievance contact works.
- [ ] DNS: SPF, DKIM and DMARC pass for email; the old Vercel URL redirects.
- [ ] The smoke suite is green on production.

## Monthly cost after this step
About ₹1,400 fixed plus AI usage (see `05-COSTS.md`).
