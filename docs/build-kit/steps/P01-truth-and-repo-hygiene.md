# P01 · Make the site true, clean the repo

| | |
|---|---|
| **Day** | Fri 18 Dec (Day 1) |
| **Part A** | Codex builds `cx/p01-truthful-site` · Claude Code verifies |
| **Part B** | Claude Code builds `cc/p01-repo-hygiene` · Codex verifies |
| **Your time** | ~1 h for this step (plus Day-1 setup) |

## Before you start
- [ ] Day-1 setup in `00-START-HERE.md` done. `docs/build-kit/` holds files 00–06 of this kit; `CLAUDE.md` and `AGENTS.md` are at the repo root.
- [ ] Repo is private; branch protection is on for `main`.

---

## Part A · BUILD PROMPT (paste into Codex)

```
Task: make every public page of the NyayAI frontend truthful, and hide the
features we've switched off. Branch: cx/p01-truthful-site. Plan first.

Context: the live site (nyay-ai-delta.vercel.app) claims things that aren't
true: "2.4M+ Indian judgments indexed", "1,187 statutes & amendments", "94%
citation accuracy, audited", SOC 2 Type II, ISO 27001, "DPDP audit
artefacts", "₹24L/yr" deployments, "₹1,200/seat", "₹58,800/yr", a two-week
paid pilot promising 8 hours saved per associate per week or "we walk",
"trained on Indian statutes, precedent and the working patterns of practising
lawyers", "Watch the 90-second demo", "Request firm access". The truth: the
statute library holds 6 personal-law Acts today (more this month), no
judgments, no audit, no certifications, no fine-tuned model. Answers come from
retrieved statute text through Claude models.

Do:
1. Search frontend/src, frontend/index.html and frontend/public for every
   number, percentage, price, certification, customer or testimonial claim,
   and the words audited, certified, trained, fine-tuned, pilot, guarantee,
   demo. List each in the PR description with file:line (start with
   HomePage.jsx, FeaturesPage.jsx, PricingPage.jsx, AboutPage.jsx, footer and
   shared components).
2. Remove every false claim or replace it with a true one. Allowed: "Answers
   from the text of Indian statutes, with section citations", "Built for
   advocates in India", "Encrypted in transit", "In beta". No other numbers.
3. Pricing page, exactly:
   - Free: limited daily use
   - Advocate: ₹799/month or ₹7,999/year
   - Founding member: ₹499/month or ₹4,999/year, for the first 50 advocates,
     price kept while subscribed
   No seat prices, enterprise tier or pilot guarantee. Buttons go to /register.
4. Replace "Watch the 90-second demo" and "Request firm access" with
   "Join the beta" → /register.
5. Feature flags: create frontend/src/config/flags.js reading
   VITE_FEATURE_MARKETPLACE, VITE_FEATURE_ORGS, VITE_FEATURE_CITIZEN_CHAT
   (default false). When false, hide the nav links AND make the routes for
   Lawyers, Consultations, Organizations, OrganizationDetail and any
   citizen-facing chat render the 404 page.
6. Footer on every public page: "NyayAI is a research and drafting aid for
   advocates. It does not give legal advice."
7. Make sure `npm run lint` and `npm run build` exist and pass.

Touch only frontend/**. Finish with a before → after list of every claim
changed, and screenshots of Home and Pricing at 360x800 and 1440x900.
```

## Part A · VERIFY PROMPT (paste into Claude Code, on branch `cx/p01-truthful-site`)

```
Verify branch cx/p01-truthful-site. You did not write it; assume claims slipped
through.
1. Grep frontend/src, index.html and public/ for digits next to: judgments,
   statutes, accuracy, users, lawyers, advocates, firms, hours, %, ₹, L, Cr;
   and for: SOC, ISO, DPDP, certified, audited, fine-tuned, trained, pilot,
   guarantee, demo, testimonial, trusted by. Every remaining hit must be true
   today. List any that aren't, with file:line.
2. Pricing matches exactly: Free; ₹799/month or ₹7,999/year; Founding ₹499/
   month or ₹4,999/year for the first 50. No other prices anywhere.
3. Flags default to false and hide Lawyers, Consultations, Organizations and
   citizen chat in both navigation and routes.
4. Footer disclaimer on every public page.
5. npm run lint && npm run build pass.
Output: findings table, then APPROVE or BLOCK. Do not edit files.
```

---

## Part B · BUILD PROMPT (paste into Claude Code)

```
Task: clean up the repo and add a CI safety net. Branch: cc/p01-repo-hygiene.
Plan first.

1. Remove from git: NyayAI-handoff.zip and the stray gitlink under
   .claude/worktrees/. Add to .gitignore: .env, .env.*, !.env.example, *.zip,
   .claude/worktrees/, backend/uploads/, coverage/, .DS_Store.
2. Node 22: "engines": {"node": "22.x"} in backend/package.json (and in
   frontend/package.json if it has engines); add .nvmrc containing 22.
3. .github/workflows/ci.yml, on pull_request and push to main,
   permissions: contents: read, three jobs:
   - backend: services postgres:16 (POSTGRES_PASSWORD=postgres, health check);
     env DATABASE_URL=postgresql://postgres:postgres@localhost:5432/nyayai_test;
     steps: checkout, setup-node 22 with npm cache, npm ci,
     npx prisma migrate deploy, npm test -- --ci.
   - frontend: npm ci, npm run lint, npm run build.
   - security: gitleaks (gitleaks/gitleaks-action@v2), then
     `npm audit --omit=dev --audit-level=high` in backend and frontend, then
     semgrep with --config p/javascript --config p/nodejsscan --config p/react
     --config p/secrets --config p/owasp-top-ten --error.
4. .gitleaks.toml (default rules, allowlist only the dummy values in
   .env.example) and .pre-commit-config.yaml running gitleaks; a short README
   note on enabling it.
5. .github/dependabot.yml: npm weekly for /backend, /frontend, /ingestion;
   github-actions monthly.
6. SECURITY.md: how to report a vulnerability (security@<domain>
   placeholder), reply within 48 hours.
7. Readme.md: replace the nyayai.vercel.app link (not our domain) with
   https://nyay-ai-delta.vercel.app; remove anything that isn't true today.
8. If npm audit fails on existing dependencies, upgrade the smallest set that
   fixes high/critical issues; list each upgrade and why.

Touch only: .gitignore, .nvmrc, backend/package.json and lock, frontend
package.json engines, .github/**, .gitleaks.toml, .pre-commit-config.yaml,
SECURITY.md, Readme.md. Don't touch frontend/src or backend/src.
Finish with the CI result and anything that failed.
```

## Part B · VERIFY PROMPT (paste into Codex, on branch `cc/p01-repo-hygiene`)

```
Verify branch cc/p01-repo-hygiene. You did not write it.
1. `git ls-files` shows no .zip, nothing under .claude/worktrees, no .env
   (only .env.example files).
2. CI: runs on PRs; backend job uses a real Postgres service and runs
   migrations before tests; permissions are read-only; no secret is echoed.
3. `npx gitleaks detect --no-banner --redact --log-opts="--all"` passes on the
   full history; semgrep uses the listed rule packs; npm audit gates on high.
4. Node 22 everywhere it's declared.
5. README has no false claims and no wrong URLs.
Output: findings table, then APPROVE or BLOCK. Do not edit files.
```

---

## Your steps
1. GitHub → Settings → Branches → protect `main`:
   - require a PR
   - require status checks `backend`, `frontend`, `security`
   - dismiss stale approvals
   - no force pushes
2. Merge Part A first. Vercel redeploys `main` within minutes. Open https://nyay-ai-delta.vercel.app and `/pricing` on your phone and read every line.
3. Merge Part B. Open a dummy PR to confirm all three CI jobs run.

## Done when
- [ ] Live Home and Pricing pages contain no claim you can't prove.
- [ ] Lawyers, Consultations and Organizations are gone from the menu, and their URLs show 404.
- [ ] CI runs three jobs on every PR; gitleaks passes on the full history.
- [ ] The repo has no zip, worktree link or `.env` tracked.

## Rollback
Revert the merge commit on `main`; Vercel redeploys the previous version.
