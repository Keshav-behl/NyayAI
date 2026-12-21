# P16 · Know when it breaks, and be able to fix it

| | |
|---|---|
| **Days** | Wed 30 Dec (Day 13) build · Fri 8 Jan (Day 22) drills |
| **Build** | Claude Code `cc/p16-ops` |
| **Verify** | Codex |
| **Your time** | ~2 h, plus 2 h of drills |

The August outage lasted four months because nothing told anyone. This step makes sure that never happens again.

## Before you start (you)
- [ ] Create a Sentry account with two projects (backend Node, frontend React); put the DSNs in Render.
- [ ] UptimeRobot is already set up from P02; add a monitor for the staging URL.

---

## BUILD PROMPT (paste into Claude Code)

```
Task: monitoring, alerts, backups and runbooks. Branch: cc/p16-ops. Plan
first.

1. Sentry for the backend (@sentry/node): release = git SHA;
   environment = staging|production; beforeSend scrubs emails, phone
   numbers, Authorization and cookie headers, request bodies, and any field
   named text, content, facts, notes, question or answer. Sample 100% of
   errors and 10% of traces. The frontend's Sentry setup is Codex's (P17);
   write the same scrubbing rules under "For Codex" in the PR.
2. Logging: winston JSON with requestId (from a middleware that sets
   X-Request-Id), method, route, status, durationMs and a hashed userId. The
   redaction from P03 stays. No request or response bodies.
3. AI spend alerts: backend/src/jobs/spendReport.js every hour (Render cron
   job): sums today's costPaise; at 50%, 80% and 100% of AI_DAILY_BUDGET_INR
   sends one email per threshold per day to FOUNDER_EMAILS.
4. Daily founders' email (8 am IST, Render cron job): yesterday's signups,
   daily active users, matters added, next dates recorded, drafts generated,
   documents analysed, AI spend, payments, error count from Sentry, p95
   latency. No personal data.
5. Backups: backend/src/jobs/backupDb.js weekly (Sunday 02:00 IST): pg_dump
   (custom format) → encrypt with age using a public key in env
   BACKUP_AGE_RECIPIENT (the private key stays offline with the founders) →
   upload to R2 under backups/YYYY-MM-DD.dump.age → keep 8 weeks. Render's
   point-in-time recovery is the first line; this is the second. Use a Render
   cron job with the Postgres client available (document how).
6. Maintenance mode: env MAINTENANCE_MODE=true makes the API return 503 with
   a friendly message for everything except /health and admin routes.
7. backend/RUNBOOK.md, extended with one section each:
   - database unreachable
   - restore from backup (step by step, both point-in-time recovery and the
     R2 dump)
   - AI provider down
   - AI budget exceeded
   - Razorpay webhooks failing
   - suspected data breach (who decides, the CERT-In 6-hour report, DPDP
     notices, preserving logs, rotating secrets, bumping tokenVersion)
   - secret leaked
   - bad deploy rollback
   Each section: symptoms, first 5 minutes, fix, verify, follow-up.
8. Unit tests: scrubbing removes the listed fields; the budget alerts fire
   once per threshold per day; maintenance mode lets health checks through.
```

## VERIFY PROMPT (paste into Codex, on branch `cc/p16-ops`)

```
Verify branch cc/p16-ops. You did not write it.
1. Trigger an error whose message contains an email and a document excerpt:
   the Sentry event (inspect with a test transport) contains neither.
2. Logs for a chat and a draft request contain no question, answer, facts or
   email.
3. The backup job's output is encrypted (can't be read without the private
   key) and old backups are pruned after 8 weeks.
4. Each runbook section has symptoms, first steps, fix and verification, and
   the commands in it actually exist.
Output: findings table, then APPROVE or BLOCK.
```

## Drills (Fri 8 Jan, on staging, with Claude Code)

| Drill | How | Pass when |
|---|---|---|
| Database restore | Restore yesterday's backup to a new staging database and point staging at it | App works with the restored data; time taken written in `docs/evidence/restore-drill.md` |
| Database down | Suspend the staging database | Uptime alert within 10 minutes; the API shows maintenance-style errors, not crashes |
| AI provider down | Set a wrong `ANTHROPIC_API_KEY` on staging | Users see "AI is unavailable, try again shortly"; reservations released; Sentry alert |
| Budget exceeded | Set `AI_DAILY_BUDGET_INR=1` on staging | Friendly refusal; founders' alert email |
| Webhook storm | Replay 50 copies of a test Razorpay event | One effect; no errors |

## Done when
- [ ] Errors reach Sentry with no personal data.
- [ ] Spend and daily emails arrive.
- [ ] The weekly encrypted backup exists in R2.
- [ ] All five drills have passed, with times recorded.
