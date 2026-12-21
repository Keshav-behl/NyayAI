# P10 · Matters and hearing dates (the Today board)

| | |
|---|---|
| **Days** | Thu 24 Dec (Day 7) backend part 1 and screens on mocks · Fri 25 Dec (Day 8) backend part 2 and wiring |
| **Build** | Claude Code `cc/p10-matters` (backend) · Codex `cx/p10-today-ui` (frontend) |
| **Verify** | each verifies the other |
| **Your time** | ~4 h |

This is the core of the first product: never miss a date, record the next one in seconds, tell the client.

---

## BUILD PROMPT · backend part 1 (paste into Claude Code)

```
Task: matters and hearings. Branch: cc/p10-matters. Follow backend/openapi.yaml
(P09) exactly; update it in the same PR if something must change.
Plan first.

1. Schema: Matter, Hearing, MatterStatus, HearingSource from
   docs/build-kit/02-ARCHITECTURE.md section 4 (you own the schema). Add the
   relations on User.
2. backend/src/services/matters/:
   - matters.js: list (filter by status and text search on title, client,
     court, case number; cursor pagination), create, get, update, delete.
     EVERY query includes ownerId = the signed-in user. CNR optional but
     validated (^[A-Z]{4}\d{12}$) and unique per owner.
   - hearings.js: list by date range (default today..today+7) with matter
     title and court; create; update; delete; next(hearingId, {outcome,
     nextDate, purpose, note}) in ONE transaction: sets outcome on the current
     hearing and creates the next one (nextDate must be today or later and
     within 2 years); if outcome is "Disposed", sets the matter DISPOSED and
     creates no next hearing.
   - share.js: buildShareText(matter, hearing, advocateName) →
     "<title>: next date <D Mon YYYY> before <court>. Purpose: <purpose>.
     – Adv. <name>" and whatsappUrl: https://wa.me/<91XXXXXXXXXX>?text=...
     when the client's phone is valid, else https://wa.me/?text=... .
     We never send messages ourselves.
   - lib/time.js: IST helpers (today in IST, date-only parsing, formatting
     "22 Jan 2027").
3. Routes and controllers per the contract; express-validator on everything;
   404 for other users' records.
4. Import (POST /matters/import/preview and /commit): accept .xlsx (use
   exceljs; NOT the npm "xlsx" package) and .csv (csv-parse); max 2 MB, 2,000
   rows; preview returns columns, 5 sample rows and a suggested mapping
   (title, client, court, case number, CNR, next date, purpose); commit creates
   matters and their next hearing (source IMPORT) inside a transaction and
   returns per-row errors. Uploads are kept in memory, never written to disk.
5. Unit tests in backend/src/__tests__/ for share text, IST dates and the
   next() transaction.
```

## BUILD PROMPT · backend part 2 (paste into Claude Code, Day 8)

```
Task: dates that reach the lawyer. Same branch, or cc/p10-notifications.
1. Daily digest: backend/src/jobs/sendDigests.js, run as a Render cron job
   at 13:30 UTC (7 pm IST) for tomorrow's hearings, and an optional morning
   run at 02:00 UTC (7:30 am IST) for today's. Email through Resend
   (services/notifications/email.js; RESEND_API_KEY env). One email per
   lawyer with hearings, grouped by court. User setting digestMode:
   FULL (titles, courts, purposes) | COUNT_ONLY | OFF, default FULL. Idempotent:
   a DigestLog row per user per day prevents duplicates if the job re-runs.
   Add both cron jobs to render.yaml.
2. Calendar feed: POST /calendar/token creates a random 32-byte token, stores
   only its sha256 (User.icsTokenHash), returns the URL once. GET
   /calendar/{token}.ics returns the next 90 days of hearings as all-day
   events (summary: matter title; location: court). Rotating the token kills
   the old URL. No other data in the feed.
3. Court data adapter (switched off): services/courtData/index.js with
   getCaseByCnr(cnr) → {nextHearingDate, stage, court} | null; providers/
   manual.js (returns null) and providers/licensedApi.js (only when
   FEATURE_COURT_DATA_API=true and COURT_DATA_API_KEY is set; calls a licensed
   provider's REST API). Results are only SUGGESTIONS the lawyer must
   confirm. Never scrape services.ecourts.gov.in or solve CAPTCHAs.
4. Tests: digest idempotency, ICS token rotation, the ICS feed showing only
   the owner's hearings.
```

## BUILD PROMPT · frontend (paste into Codex; on mocks on Day 7, real API on Day 8)

```
Task: the Today board and matters screens. Branch: cx/p10-today-ui. Follow
docs/build-kit/03-DESIGN.md sections 3–5 and backend/openapi.yaml. Use the P14
components. Run against `npm run mock` until the backend is merged.

1. Today (home after login): sections Tomorrow, Today, This week, grouped by
   court; each row shows matter title, purpose and a "Next date" button.
   Skeleton loading; empty state ("No hearings. Add a matter or import your
   diary").
2. Next-date sheet: outcome chips (Adjourned, Evidence, Arguments, Order
   reserved, Disposed), a native date input (defaults to empty, can't be in
   the past), purpose, optional note; buttons Save and "Save & share" (opens
   the whatsappUrl in a new tab). Optimistic update with rollback on error;
   queue and retry when offline.
3. Matters: searchable list with status filter; Add matter form; Matter
   detail with a hearing timeline and actions (Next date, Share, Draft for
   this matter, Edit).
4. Import wizard: upload → map columns (dropdowns pre-filled from
   suggestedMapping) → preview first 5 rows → import → results with row
   errors.
5. Settings: digest mode, "Subscribe in your calendar" (shows the ICS URL
   once with a copy button, and a "rotate link" button).
6. Tests: Vitest for the next-date sheet logic; Playwright flow: add matter →
   add hearing for tomorrow → appears in Tomorrow → record next date → moves.
Screenshots at 360x800 and 1440x900 in the PR.
```

## VERIFY PROMPTS
- **Codex verifies `cc/p10-matters`:** use the per-PR security prompt (`04` §4), then add:
  ```
  Also: user B cannot see user A's hearings through /hearings, /matters,
  the import commit (by guessing an uploadId), the ICS feed (with A's old
  rotated token), or the digest job. Next() with a past date or another
  user's hearing fails. A 2,001-row file is rejected. Formula cells in .xlsx
  (=HYPERLINK...) are imported as plain text, never evaluated.
  ```
- **Claude Code verifies `cx/p10-today-ui`:**
  ```
  Verify the Today UI. You did not write it. Check: no raw HTML rendering of
  matter titles or notes (try a title like <img src=x onerror=alert(1)>);
  the WhatsApp link is built from the server's whatsappUrl only; offline retry
  doesn't create duplicate hearings (idempotency key or a check); dates show
  as "22 Jan 2027" in IST; works at 360 px wide. Output findings, APPROVE or
  BLOCK.
  ```

## Done when
- [ ] On staging, using your own phone:
  - add 3 matters
  - import 20 rows from an Excel file
  - see Tomorrow
  - record a next date in under 10 seconds
  - share it on WhatsApp
- [ ] The digest email arrives at 7 pm; the calendar subscription shows the hearings.
- [ ] Cross-user tests pass.
