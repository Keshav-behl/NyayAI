# Day-by-day plan: Fri 18 Dec 2026 to Fri 15 Jan 2027

29 days. Two agents build in parallel on separate branches; each verifies the other's work; you merge.

**Assumptions:**
- You put in about 3–4 hours on weekdays and 6–8 on weekends, about 30 hours a week. The agents do most of the typing; your time goes on dashboards, checking, merging and lawyers.
- If exams or a full-time internship take those hours, push every date back by the hours lost. Don't compress the plan.
- Your co-founder needs about 1 hour a day, plus the interviews.

**Labels used below:**
- **CC** = Claude Code
- **CX** = Codex
- **P01** etc. = the step files in `steps/`

## The four weeks at a glance

| Week | Theme | By the end of the week |
|---|---|---|
| 1 · 18–24 Dec | Stop the bleeding | Truthful site; production restored; critical security fixes merged; AI switched to a licensed provider with per-user limits; API contract agreed; 4 lawyer interviews done |
| 2 · 25–31 Dec | Build the product | Today board, drafting and documents working end to end on staging; manual UPI payments; legal pages drafted; monitoring on; 10 interviews done; security audit 1 |
| 3 · 1–7 Jan | Beta with real lawyers | Audit 1 fixed; production domain live; 10 lawyers onboarded; accuracy ≥ 80% on the 50-question test |
| 4 · 8–15 Jan | Harden, convert, launch | Security audit 2 clean; founding members paying; launch to the next 20 lawyers on 15 Jan |

---

## Week 1: stop the bleeding

### Fri 18 Dec · Day 1 · Make it true
- **CC:** P01 part B: repo cleanup, CI skeleton, Node 22, secret scanning.
- **CX:** P01 part A: remove every false claim from the site, hide marketplace and organisations.
- **You (3 h):** Day-1 setup from `00-START-HERE.md`: private repo, branch protection, gstack in both agents, CLAUDE.md and AGENTS.md committed.
- **Co-founder:** start the list of 30 lawyers: name, court, practice area, years, phone.
- **Verify:** CX verifies P01-B; CC verifies P01-A against the truth checklist in P01.
- **Done when:** the merged site makes only true claims (Vercel redeploys on merge); CI runs on every PR.

### Sat 19 Dec · Day 2 · Bring production back
- **CC:** P02 code part: `render.yaml` on paid plans, migrations as a pre-deploy step, a startup that fails loudly, a minimal `/health`.
- **CX:** P04 part 1: test setup with a real Postgres in CI; tests for today's P02 changes.
- **You (4 h):** P02 dashboard steps: new paid database, Starter plan, `DATABASE_URL`, deploy, recreate the admin user, uptime monitor with phone alerts.
- **Verify:** CX verifies P02; you confirm `/health` stays green.
- **Done when:** the backend answers on its first request (no 50-second wake-up), and a test alert reached your phone.

### Sun 20 Dec · Day 3 · Close the critical holes
- **CC:** P03 backend: trust proxy, per-user rate limits, conversation ownership, hashed tokens and keys, 15-minute logins with a refresh cookie, active-user check, no lawyer emails in public responses, feature flags off.
- **CX:** P03 frontend part (login token in memory plus refresh cookie) and P04 part 2: write the security tests first, so CC's fixes must pass them.
- **You (5 h):** review both PRs; run `/review` and `$review`; merge CC first, then CX.
- **Verify:** CX runs the P03 security verify prompt against CC's branch; CC verifies CX's frontend auth.
- **Done when:** the ownership, rate-limit, inactive-user and token-reuse tests all pass in CI.

### Mon 21 Dec · Day 4 · Licensed AI with limits
- **CC:** P05: one AI module, Anthropic as the provider (Claude Haiku 5.5 for routine tasks, Claude Sonnet 5.5 for drafting), usage counted per user, daily caps, a daily spend ceiling. The NVIDIA trial endpoint is blocked in production.
- **CX:** P07 part 1: collect the official IPC-BNS, CrPC-BNSS and Evidence Act-BSA correspondence tables and extract them into CSV files.
- **You (2 h):** create the Anthropic API account and a spend limit in its console; put the key in Render (never in chat).
- **Co-founder:** finish the list of 30; book interview slots from 23 Dec.
- **Verify:** CX verifies P05 (caps and cost maths); CC verifies P07's extraction script.
- **Done when:** a test user hits the free cap and gets a clear message; the cost of each call is logged in paise.

### Tue 22 Dec · Day 5 · Make search find the right law
- **CC:** P06: search every ingested Act, fix the ingestion bugs, ingest the priority Acts your co-founder picks, "No source found" instead of guessing, code that checks each citation.
- **CX:** P08: accuracy-test harness (runner, scoring, report, CI job).
- **You + co-founder (3 h):** confirm the first product (Today board + drafting) on calls with 3 lawyers from the list. Co-founder writes the first 25 test questions with expected sections.
- **Verify:** CX verifies P06; CC verifies P08.
- **Done when:** the harness runs and prints a baseline score, whatever it is.

### Wed 23 Dec · Day 6 · Agree the contract, start the screens
- **CC:** P09: OpenAPI contract for matters, hearings, drafts, templates, documents, billing, usage and consent, plus a mock server.
- **CX:** P14 part 1: design tokens, components, app shell (bottom navigation on phones, sidebar on desktop), from `03-DESIGN.md`.
- **You (4 h):** interviews 1–2 (use the guide in `03-DESIGN.md`: watch, don't demo). Review the contract with CX before CC merges it.
- **Verify:** CX approves the contract from the frontend side; CC checks the components for accessibility and unsafe HTML.
- **Done when:** the contract is merged and the mock server runs.

### Thu 24 Dec · Day 7 · Matters API, screens against mocks
- **CC:** P10 backend part 1: Matter and Hearing models, CRUD, today/tomorrow/week queries, "record next date" endpoint, Excel import.
- **CX:** P14 part 2: Today board, Matters list, Matter detail and the next-date sheet, built against the mock server.
- **You (4 h):** interviews 3–4. **Week-1 checkpoint (1 h):** update this calendar from what you've learned; move anything that slipped.
- **Verify:** CX verifies P10 backend part 1 (ownership on every query); CC verifies the screens.
- **Checkpoint:** production up, critical fixes merged, licensed AI with caps, contract agreed, 4 interviews done.

---

## Week 2: build the product

### Fri 25 Dec · Day 8 · Dates that reach the lawyer (light day)
- **CC:** P10 backend part 2: daily digest email (Render cron job, 7 pm IST), calendar feed (ICS), WhatsApp share text, a court-data adapter with manual entry now and a licensed provider later (switched off by default).
- **CX:** P10 frontend: wire the screens to the real API; import wizard.
- **You (2 h):** merge, try it on your own phone.
- **Verify:** cross-verify both PRs.

### Sat 26 Dec · Day 9 · Money path, documents
- **CC:** small schema PR for P12 first (document storage fields), then P13 part A: plans, subscriptions, entitlements, manual UPI with admin activation.
- **CX:** P12 part 1: uploads to private Cloudflare R2 storage with short-lived links; proper Word parsing that keeps Hindi text.
- **You (6 h):** apply for Razorpay with the company's documents (approval takes days, so start now); interviews 5–6.
- **Verify:** CX runs the money verify prompt on P13-A; CC runs the file-handling verify prompt on P12.

### Sun 27 Dec · Day 10 · Drafting engine, OCR
- **CC:** P11 backend part 1: templates (upload the lawyer's own Word file, detect placeholders), drafts generated from a matter's facts plus retrieved law, Word export.
- **CX:** P12 part 2: OCR for scans (English and Hindi), long documents analysed in parts, analysis as a background job.
- **You (6 h):** merge and test; set up Cloudflare R2 keys in Render.
- **Co-founder:** five starter templates as Word files (suggestions in P11), and 25 more test questions (50 total).
- **Verify:** cross-verify.

### Mon 28 Dec · Day 11 · Drafting you can use
- **CC:** P11 backend part 2: citations checked against retrieved text, unknown facts marked [[TO FILL]], personal clause library, Hindi option, "AI-generated draft" labels.
- **CX:** P11 frontend: drafting studio (pick template, pick matter, fill facts, generate, edit, export).
- **You (4 h):** interviews 7–8; write down the top 3 pains you keep hearing and adjust P10/P11 if needed.
- **Co-founder:** review 5 generated drafts for legal quality.
- **Verify:** cross-verify; co-founder signs off on draft quality before beta.

### Tue 29 Dec · Day 12 · Legal pages and consent, analytics
- **CC:** P15: Terms, Privacy Policy (DPDP), refund policy (Razorpay needs it), AI disclaimer, sub-processor list, grievance contact, consent at signup, data export and account deletion.
- **CX:** P15 pages and consent screens (using CC's text), then P17: privacy-safe analytics events, thumbs-up/down feedback, frontend Sentry, onboarding checklist.
- **You (3 h):** merge.
- **Co-founder:** review every legal page (2 h).
- **Verify:** CX verifies P15 flows; CC verifies that P17 sends no personal data.

### Wed 30 Dec · Day 13 · Monitoring, first real accuracy score, staging
- **CC:** P16: Sentry, logs with personal data removed, spend alerts, daily founders' email, backups to R2, runbooks. Then the small staging blueprint from P18.
- **CX:** P08 run: full 50-question test, report, list of retrieval gaps for CC.
- **You (5 h):** P18 part 1: create the staging environment. Interviews 9–10.
- **Verify:** cross-verify.

### Thu 31 Dec · Day 14 · Security audit 1
- **CC:** full-repo audit using the audit prompt in `04-SECURITY-VERIFICATION.md`, focused on what CX built.
- **CX:** the same audit, focused on what CC built.
- **You (4 h):** merge the two finding lists, mark duplicates, decide fix order. **Week-2 checkpoint.**
- **Checkpoint:** on staging, a lawyer can add a matter, record a next date, get the digest, generate a draft, export it and pay by UPI. 10 interviews done. Audit 1 complete.

---

## Week 3: beta with real lawyers

### Fri 1 Jan · Day 15 · Fix audit 1 (light day)
- **CC:** fix critical and high backend findings from audit 1.
- **CX:** fix critical and high frontend and test findings.
- **You (2 h):** merge; re-run each finding's test.

### Sat 2 Jan · Day 16 · Gateway payments
- **CC:** P13 part B: Razorpay subscriptions with UPI AutoPay, verified and duplicate-safe webhooks (only if Razorpay has approved the account; otherwise harden the manual path).
- **CX:** billing page, checkout UI, webhook tests (bad signature, the same event twice, events out of order).
- **You (5 h):** create the plans in the Razorpay dashboard (test mode first); one real ₹499 payment with your own card or UPI.
- **Verify:** CX runs the money verify prompt; CC verifies the UI never treats a browser-side "success" as payment.

### Sun 3 Jan · Day 17 · Production domain and deploy pipeline
- **CC:** P18 part 2: domain, `api.` and `app.` subdomains, cookie settings, security headers, promoting staging to production, frontend moved off Vercel Hobby (see P18).
- **CX:** Playwright smoke tests that run against staging and production.
- **You (6 h):** buy the domain, DNS in Cloudflare, custom domains in Render, environment variables.
- **Done when:** the smoke tests pass on production.

### Mon 4 Jan · Day 18 · Beta day 1
- **You + co-founder (5 h):** onboard 5 lawyers from the interviews (15-minute call each, import their diary, a 7-day trial).
- **CC + CX:** bug rotation: CC fixes backend issues, CX fixes frontend issues, each verifying the other's fixes the same day.

### Tue 5 Jan · Day 19 · Beta day 2
- **You + co-founder (4 h):** onboard 5 more (10 total).
- **CC:** fix the corpus and search gaps from the accuracy report; re-run the test.
- **CX:** fix the beta UI issues; mobile polish.

### Wed 6 Jan · Day 20 · Speed and polish
- **CX:** P14 performance pass: page load under 2.5 s on a slow 4G phone; Hindi labels for the key buttons.
- **CC:** tune caps and costs from real usage; check the spend logs.
- **You (3 h):** call 3 beta lawyers: what did you use, what annoyed you?

### Thu 7 Jan · Day 21 · Watch them use it
- **You (4 h):** sit with 3 beta lawyers while they use it (in person if possible). Write down every hesitation.
- **CC + CX:** fix the top 5 issues each.
- **Week-3 checkpoint:**
  - 10 lawyers onboarded
  - at least 5 using it 3+ days a week
  - accuracy test ≥ 80% (right section in the top 5) with zero invented sections
  - payments working (gateway or manual)

---

## Week 4: harden, convert, launch

### Fri 8 Jan · Day 22 · Drills
- **CC:** P16 drills on staging: database down → restore from backup; AI provider down → fallback message; a webhook storm. Then the small metrics API for the founders' dashboard (P17).
- **CX:** P17 founders' dashboard (activation, weekly use, payments).
- **You (3 h):** run the drills with CC; write down how long each recovery took.

### Sat 9 Jan · Day 23 · Final public pages, receipts
- **CX:** P14 final: public home and pricing pages (true claims only, ₹799 list, ₹499 founding), legal page links, help page.
- **CC:** P13: receipts by email; GST invoice fields only if you're GST-registered.
- **You (5 h):** read every public page aloud. Delete anything you can't prove.

### Sun 10 Jan · Day 24 · Security audit 2
- **CC + CX:** audit 2 from `04-SECURITY-VERIFICATION.md`:
  - each agent audits the other's code again
  - OWASP ZAP baseline scan against staging
  - dependency and secret scans
  - cross-user access tests
  - prompt-injection tests through uploaded documents
- **You (6 h):** restore-from-backup drill sign-off; triage findings.

### Mon 11 Jan · Day 25 · Conversion day
- **You + co-founder (4 h):** ask every beta lawyer to become a founding member (₹499 a month or ₹4,999 a year). Use the script in P19. Record each yes, no and reason.
- **CC + CX:** fix the audit 2 findings.

### Tue 12 Jan · Day 26 · Full regression
- **CX:** full test run: unit tests, Playwright end to end, accuracy test.
- **CC:** production configuration audit from the P18 launch checklist (environment variables, CORS, cookies, headers, backups, alerts, caps).
- **You (3 h):** fix-or-cut decisions on anything still open.

### Wed 13 Jan · Day 27 · Help and demo
- **CC:** help pages and onboarding guide; outreach messages for P19, kept within Bar Council rules.
- **CX:** landing page polish.
- **You (4 h):** record a real 90-second demo on your phone, or remove the demo link.

### Thu 14 Jan · Day 28 · Freeze and go/no-go
- **Code freeze at 6 pm.** Only launch-blocking fixes after this.
- **You + co-founder (2 h):** go/no-go using the sign-off list in `04-SECURITY-VERIFICATION.md` and P18's launch checklist. If any "must" is red, launch on 18 Jan instead. Don't launch broken.

### Fri 15 Jan · Day 29 · Launch
- **You + co-founder:** P19:
  - invite the next 20 lawyers from the list
  - message bar-association contacts (start with associations not caught in disputes)
  - founding-member deadline 31 Jan
- **CC + CX:** on call for fixes; watch errors and spend.
- **Evening:** write the plan for 16–31 Jan from real numbers. **Sun 17 Jan:** check the assignment: 10 lawyers paying and using it 3+ days a week. Use the kill criteria in the gstack review.

### After launch: judgments (P20)
- From **Sat 16 Jan**: Supreme Court and Punjab & Haryana High Court judgments from the bulk open datasets (`steps/P20`).
- Its 5-minute sizing commands can run on any evening in week 4, so the work starts fast.

---

## Daily rhythm (15 minutes, every day)

1. Morning: check the uptime monitor, Sentry, yesterday's AI spend and the founders' email.
2. Start the day's two build prompts; while agents work, do your "You" task.
3. Evening: verify prompts, merge, and move anything unfinished to tomorrow in this file.
