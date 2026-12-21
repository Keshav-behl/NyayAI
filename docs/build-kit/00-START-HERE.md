# NyayAI build kit: start here

Written 18 Dec 2026 from the NyayAI repo at commit `aa3b8a6`, the live Render and Vercel setup, and the gstack review ("NyayAI: gstack review, no sugar coating").

**Goal for Fri 15 Jan 2027:** a working, truthful, secure product that at least 10 lawyers pay for and use at least three days a week. Every file in this kit serves that goal. Anything that doesn't is listed as cut.

---

## What you are building by 15 January

**NyayAI Desk: a daily assistant for district-court litigators.**

1. **Today board.** Today's and tomorrow's hearings across all of a lawyer's matters. After a hearing, recording the next date takes two taps. A daily digest email arrives the evening before, and a share button sends the next date to the client on WhatsApp.
2. **Drafting studio.** Fills the lawyer's own Word formats, or five starter templates, from a matter's facts. Every section it cites has been checked against the statute text. Exports to Word.
3. **Research.** Answers questions from the text of Indian statutes with section citations. Maps old sections to new ones (IPC to BNS, CrPC to BNSS, Evidence Act to BSA), and says "No source found" instead of guessing.
4. **Documents.** Upload PDFs, Word files and scans (read with OCR, text recognition from images), and get summaries and issue lists.
5. **Billing.** List price ₹799 a month or ₹7,999 a year. Founding members (first 50) pay ₹499 a month or ₹4,999 a year, by UPI.

**Switched off by feature flags (the code stays, the features are hidden and their routes return 404):**
- lawyer marketplace and consultations
- organisations and API keys
- the public citizen chat

**Not started before 15 Jan:**
- judge analytics
- the regional-language pipeline (beyond Hindi labels for key buttons)
- moving to AWS
- other countries
- fine-tuning

---

## Files in this kit

| File | What it is |
|---|---|
| `01-CALENDAR-18Dec-to-15Jan.md` | Day-by-day plan: what Claude Code, Codex, you and your co-founder do each day |
| `02-ARCHITECTURE.md` | System design, data model, AI layer, environments, when to move to AWS |
| `03-DESIGN.md` | Users, flows, screens, design system, interview and usability scripts |
| `04-SECURITY-VERIFICATION.md` | Threat model, checks for every PR, two full audits, go/no-go sign-off |
| `05-COSTS.md` | Monthly and one-time costs in rupees |
| `06-DECISIONS-AND-RISKS.md` | Decisions made and why; risk register |
| `drop-into-repo/CLAUDE.md` | Project rules Claude Code reads automatically (copy to repo root) |
| `drop-into-repo/AGENTS.md` | Project rules Codex reads automatically (copy to repo root) |
| `steps/P01` to `steps/P19` | One file per build step, each with a build prompt for one agent, a verify prompt for the other, and "done when" checks |
| `steps/P20` | After launch: Supreme Court and Punjab & Haryana High Court judgments from the bulk open datasets |

**Which files make the data:**
- **P06:** statutes. Runs the repo's `ingestion/scripts/` pipeline (`scrapeIndiaCode.js` → `extractPdf.js` → `chunkActs.js` → `enrichMetadata.js` → `ingestPinecone.js`).
- **P07:** IPC→BNS, CrPC→BNSS and Evidence Act→BSA tables.
- **P08:** the 50 test questions.
- **P20:** judgments, from bulk downloads.

---

## Who builds what

**The rule: one agent builds, the other verifies, you merge.** No agent reviews its own work.

| Who | Builds | Verifies |
|---|---|---|
| **Claude Code** | Backend and infrastructure: security fixes, AI layer, search over the statutes, matters and drafting APIs, payments, legal pages, monitoring, hosting config | Everything Codex builds |
| **Codex** | Frontend and quality: truthful site, design system and screens, tests and CI, IPC-BNS mapping data, accuracy test harness, documents/OCR, analytics | Everything Claude Code builds |
| **You (Keshav)** | Dashboards and secrets (Render, Vercel, Razorpay, Cloudflare, Anthropic), merging, running the checks, onboarding beta lawyers | Final click-through on staging before every merge |
| **Co-founder** | Lawyer list and interviews, starter templates, accuracy-test questions, legal review of the mappings and policies, Bar Council questions | Legal correctness of anything the product says about law |

**Files each agent may touch** (so both can work on the same day without merge conflicts):

| Area | Owner |
|---|---|
| `backend/src/**`, `ingestion/**`, `render.yaml` | Claude Code, except where a step file names Codex (P07 mapping route, P12 documents service) |
| `backend/src/__tests__/` (unit tests) | Whichever agent wrote the code being tested |
| `backend/prisma/schema.prisma` and migrations | **Claude Code only.** If a Codex step needs a schema change, Claude Code makes it first in a small PR |
| `frontend/**`, `e2e/**` | Codex |
| `backend/tests/**`, `eval/**`, `data/mappings/**` | Codex |
| `backend/openapi.yaml` (the API contract, P09) | Claude Code writes it, Codex must approve changes |
| `package.json` / lock files | Whichever agent owns that package (backend: Claude Code, frontend: Codex) |

---

## How to run a step

1. Open the step file and do its "Before you start" list.
2. Create the branch named in the file. Give each agent its own git worktree so they never share a working folder:
   ```bash
   git switch main && git pull
   git worktree add ../nyayai-cc  -b <claude-code-branch>
   git worktree add ../nyayai-cx  -b <codex-branch>
   ```
3. Paste the **BUILD PROMPT** into the builder agent from inside its worktree. Let it plan first, approve the plan, then let it build.
4. Run the **Done when** checks yourself.
5. Push and open a PR. In the other agent, check out that branch and paste the **VERIFY PROMPT**, then run gstack's review (`/review` in Claude Code, `$review` in Codex).
6. Send the findings back to the builder agent, fix, re-verify, then squash-merge. Keep PRs small (aim for under ~400 changed lines).

---

## Day-1 setup (about 90 minutes)

1. **GitHub:** make `Keshav-behl/NyayAI` private. Turn on branch protection for `main`: require a PR and passing CI, no force-push.
2. **gstack in both agents** (read what `./setup` adds to your settings before accepting):
   ```bash
   # Claude Code
   git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack
   cd ~/.claude/skills/gstack && ./setup
   # Codex
   git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/gstack
   cd ~/gstack && ./setup --host codex
   ```
3. Copy `drop-into-repo/CLAUDE.md` and `drop-into-repo/AGENTS.md` to the repo root, and files `00`–`06` of this kit into `docs/build-kit/` (the prompts point there). Commit them on `main` in one small PR. Keep the `steps/` folder outside the repo or in `docs/build-kit/steps/`, as you prefer.
4. Local database: `docker compose up -d` (the repo's `docker-compose.yml`), then `cd backend && npx prisma migrate deploy`.
5. Make local `.env` files from `.env.example`. **Never paste a real key into an agent chat.** Agents get test keys only.

---

## Safety rules for working with agents

- Agents never get production credentials: not the production `DATABASE_URL`, not Razorpay live keys, not the Render or Cloudflare API tokens.
- Every migration is reviewed by the other agent and applied to staging before production. Run gstack's `/careful` in Claude Code before any database or infrastructure command.
- Anything touching login, permissions, money, files or AI gets the security verify prompt from `04-SECURITY-VERIFICATION.md`, not just a code review.
- No claim goes on the website unless you can show the evidence for it.
- Never scrape `services.ecourts.gov.in` or solve CAPTCHAs. Use manual entry or a licensed data provider.
- Client documents never go to free or trial AI endpoints (NVIDIA's build.nvidia.com trial is for testing only; see P05).

---

## Definition of done (every step)

- [ ] CI is green: lint, tests and build pass.
- [ ] Risky paths have tests: login, ownership, money, AI limits, uploads.
- [ ] The other agent has verified it, with no open critical or high findings.
- [ ] You clicked through it on staging (from P18 onwards) or locally before that.
- [ ] No secrets, no personal data in logs, no false claims.

---

## If you fall behind

Drop in this order:
1. P17 founder dashboard
2. OCR for scans in P12 (keep PDF and Word)
3. The Razorpay gateway in P13 (keep manual UPI)
4. Hindi labels

**Never drop:**
- P02 (production restored)
- P03 (security fixes)
- the AI limits in P05
- P15 legal pages
- the two security audits
- a truthful site

---

## Related documents

- gstack review: https://claude.ai/artifact/DPHWeb87n6irNwZX53pcxw
- Long-term architecture, compliance and grants plan (for the AWS phase, not this month): https://claude.ai/artifact/KRMobF2XZV8YWNTwW46NZ8
