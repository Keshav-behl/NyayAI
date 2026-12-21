# Architecture for the next 90 days

**Principles**
- Boring technology.
- One region, one database.
- Small modules behind interfaces, so moving to AWS Mumbai later is a swap, not a rewrite.
- Nothing here is new technology: it's the current stack (Node/Express, Prisma/Postgres, Pinecone, React/Vite) made production-safe and pointed at one product.

---

## 1. System diagram

```mermaid
flowchart LR
  L[Lawyer: phone or laptop] -->|HTTPS| FE[Frontend: React SPA<br/>Render Static Site or Vercel Pro]
  L -->|HTTPS + refresh cookie| API[API: Node/Express<br/>Render Starter, Oregon]
  API --> PG[(Postgres<br/>Render Basic-256mb)]
  API --> PC[(Pinecone<br/>statute sections)]
  API --> AN[Anthropic API<br/>Haiku 5.5 / Sonnet 5.5]
  API --> R2[(Cloudflare R2<br/>private files)]
  API --> RS[Resend: email]
  API --> RZ[Razorpay: UPI AutoPay]
  RZ -->|signed webhooks| API
  CRON[Render cron jobs<br/>digest 7 pm IST, backups] --> PG
  CRON --> RS
  CRON --> R2
  API -. off by default .-> EC[Licensed court-data API]
  API --> SE[Sentry]
  FE --> PH[PostHog, only with consent]
  UP[UptimeRobot] --> API
```

## 2. Main request flows

**Research question**
1. Check auth and the user's daily cap.
2. Retrieval searches all live namespaces in Pinecone.
3. If nothing scores above the threshold, return "No source found" (no model call).
4. Otherwise send the prompt (cached system prompt + retrieved sections + question) to Haiku 5.5.
5. Check every cited section against the retrieved chunks; drop or flag the ones that don't match.
6. Stream the answer with verified citations and IPC-BNS mapping chips.
7. Record usage in paise.

**Recording a next date**
1. `POST /hearings/:id/next` with outcome, next date and note.
2. One database transaction closes the current hearing and creates the next one.
3. The answer includes WhatsApp share text.

**Generating a draft**
1. Check the draft cap.
2. Load the template (system or the lawyer's own `.docx` from R2) and the matter's facts.
3. Retrieval for the legal grounds.
4. Sonnet 5.5 returns JSON field values only: unknown facts come back as `[[TO FILL]]`, citations only from the retrieved sections.
5. Verify citations.
6. Fill the lawyer's own `.docx` with docxtemplater, or render the starter template.
7. Store the draft and return it.

**Analysing a document**
1. Upload to R2 (private) after checking the file type, size and page count.
2. A background job extracts text: PDF text, Word through mammoth, OCR for scans in English and Hindi.
3. Haiku 5.5 analyses it in parts, then combines the results.
4. The analysis is saved; the frontend polls for status.

**Payment**
1. Checkout creates a Razorpay subscription. The browser's "success" is never trusted.
2. The webhook's signature is verified on the raw request body.
3. The event ID is stored (unique), so the same event can't take effect twice.
4. The subscription and entitlements are updated in one transaction; the audit log gets a row.

## 3. Backend layout

```
backend/src/
  app.js, index.js
  config/          env.js (validated with zod), flags.js
  lib/             authz.js (assertOwner), errors.js, time.js (IST helpers), redact.js
  middleware/      authenticate.js, requireRole.js, entitlements.js, rateLimits.js,
                   validate.js, upload.js, errorHandler.js
  routes/          one file per resource
  controllers/     thin: validate → call service → respond
  services/
    ai/            index.js, router.js, pricing.js, prompts/, providers/anthropic.js,
                   providers/nvidia.dev.js (blocked when NODE_ENV=production)
    retrieval/     index.js, namespaces.js, citations.js
    mapping/       sectionMap.js (reads data/mappings/*.csv)
    matters/       matters.js, hearings.js, import.js, ics.js, share.js
    courtData/     index.js, providers/manual.js, providers/licensedApi.js (flag off)
    drafting/      templates.js, generate.js, docxFill.js, clauses.js
    documents/     storage.js (R2), extract.js, analyze.js, jobs.js
    billing/       plans.js, manualUpi.js, razorpay.js, webhooks.js
    usage/         counters.js, caps.js
    notifications/ email.js (Resend), digest.js
    compliance/    consent.js, exportData.js, deleteAccount.js
  jobs/            sendDigests.js, backupDb.js, spendReport.js
```

Controllers never call Prisma for another user's rows. Every read and write of user-owned data goes through a service that takes `userId` and puts it in the `where` clause.

## 4. Data model changes (Prisma)

All schema changes are made by Claude Code only (see `00-START-HERE.md`). New tables use the repo's convention of `@@map("snake_case")`.

```prisma
// --- auth hardening (P03) ---
model RefreshToken {           // replaces the plain-text token column
  id           String    @id @default(uuid())
  tokenHash    String    @unique          // sha256(token + REFRESH_TOKEN_PEPPER)
  familyId     String                     // rotation family, for reuse detection
  userId       String
  expiresAt    DateTime
  revokedAt    DateTime?
  replacedById String?
  createdAt    DateTime  @default(now())
  user         User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([familyId])
  @@map("refresh_tokens")
}
// User gets: tokenVersion Int @default(0), icsTokenHash String? @unique
// Organization.apiKey: set to NULL by migration; the nyay_ API-key path in
// middleware/authenticate.js is removed while organisations are switched off.

// --- the product (P10, P11) ---
model Matter {
  id          String       @id @default(uuid())
  ownerId     String
  title       String                      // "Sharma v. Sharma"
  clientName  String?
  clientPhone String?                     // never sent to the AI provider
  court       String                      // "Civil Judge (Jr. Div.), Karnal"
  caseType    String?                     // "Complaint u/s 138 NI Act"
  caseNumber  String?
  cnr         String?                     // 16 chars: ^[A-Z]{4}\d{12}$
  stage       String?
  status      MatterStatus @default(ACTIVE)
  notes       String?      @db.Text
  hearings    Hearing[]
  drafts      Draft[]
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
  owner       User         @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  @@index([ownerId, status])
  @@unique([ownerId, cnr])
  @@map("matters")
}
enum MatterStatus { ACTIVE DISPOSED ARCHIVED }

model Hearing {
  id        String        @id @default(uuid())
  matterId  String
  ownerId   String                        // denormalised for fast "today" queries
  date      DateTime      @db.Date        // court date in IST, no time part
  purpose   String?                       // "Evidence", "Arguments"
  outcome   String?                       // filled after the hearing
  source    HearingSource @default(MANUAL)
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt
  matter    Matter        @relation(fields: [matterId], references: [id], onDelete: Cascade)
  @@index([ownerId, date])
  @@map("hearings")
}
enum HearingSource { MANUAL IMPORT COURT_DATA }

model Template {
  id           String   @id @default(uuid())
  ownerId      String?                    // null = starter template for everyone
  name         String
  category     String                     // "Bail", "NI Act 138", "Reply to notice"
  language     String   @default("en")
  storageKey   String                     // .docx in R2
  placeholders Json                       // [{key, label, type, required}]
  version      Int      @default(1)
  createdAt    DateTime @default(now())
  @@index([ownerId])
  @@map("templates")
}

model Draft {
  id         String      @id @default(uuid())
  ownerId    String
  matterId   String?
  templateId String?
  title      String
  facts      Json
  fields     Json                         // model output, after verification
  citations  Json                         // [{act, section, verified}]
  storageKey String?                      // exported .docx in R2
  status     DraftStatus @default(GENERATED)
  model      String
  costPaise  Int         @default(0)
  createdAt  DateTime    @default(now())
  updatedAt  DateTime    @updatedAt
  matter     Matter?     @relation(fields: [matterId], references: [id], onDelete: SetNull)
  @@index([ownerId, createdAt])
  @@map("drafts")
}
enum DraftStatus { GENERATED EDITED EXPORTED }

model ClauseSnippet {
  id        String   @id @default(uuid())
  ownerId   String
  title     String
  text      String   @db.Text
  tags      String[]
  createdAt DateTime @default(now())
  @@index([ownerId])
  @@map("clause_snippets")
}

// --- money and limits (P05, P13) ---
model Plan {
  id            String  @id               // "FREE", "FOUNDING_M", "FOUNDING_Y", "ADVOCATE_M", "ADVOCATE_Y"
  name          String
  pricePaise    Int                       // 49900 = ₹499
  interval      String                    // "month" | "year" | "none"
  limits        Json                      // {answersPerDay, draftsPerDay, docAnalysesPerMonth}
  razorpayPlanId String?
  isActive      Boolean @default(true)
  @@map("plans")
}

model Subscription {
  id                     String    @id @default(uuid())
  userId                 String    @unique
  planId                 String
  status                 SubStatus
  currentPeriodEnd       DateTime?
  razorpaySubscriptionId String?   @unique
  cancelAtPeriodEnd      Boolean   @default(false)
  createdAt              DateTime  @default(now())
  updatedAt              DateTime  @updatedAt
  @@map("subscriptions")
}
enum SubStatus { TRIAL ACTIVE PAST_DUE CANCELLED EXPIRED }

model Payment {
  id          String   @id @default(uuid())
  userId      String
  amountPaise Int
  method      String                      // "MANUAL_UPI" | "RAZORPAY"
  reference   String   @unique            // UTR or Razorpay payment id
  status      String                      // "PENDING" | "CAPTURED" | "FAILED" | "REFUNDED"
  verifiedBy  String?                     // admin user id for manual UPI
  createdAt   DateTime @default(now())
  @@map("payments")
}

model WebhookEvent {
  id         String   @id                 // provider's event id: the unique key that stops a duplicate event taking effect twice
  type       String
  receivedAt DateTime @default(now())
  @@map("webhook_events")
}

model UsageCounter {
  id          String   @id @default(uuid())
  userId      String
  day         DateTime @db.Date           // IST day
  answers     Int      @default(0)
  drafts      Int      @default(0)
  docAnalyses Int      @default(0)
  tokensIn    Int      @default(0)
  tokensOut   Int      @default(0)
  costPaise   Int      @default(0)
  @@unique([userId, day])
  @@map("usage_counters")
}

// --- compliance and feedback (P15, P17) ---
model Consent {
  id          String    @id @default(uuid())
  userId      String
  purpose     String                      // "TERMS_PRIVACY" | "AI_DOCUMENTS" | "ANALYTICS"
  version     String                      // policy version shown
  givenAt     DateTime  @default(now())
  withdrawnAt DateTime?
  @@index([userId, purpose])
  @@map("consents")
}

model Feedback {
  id         String   @id @default(uuid())
  userId     String
  targetType String                       // "ANSWER" | "DRAFT" | "ANALYSIS"
  targetId   String
  rating     Int                          // 1 = up, -1 = down
  reason     String?
  createdAt  DateTime @default(now())
  @@map("feedback")
}
// Document gets: storageKey String?, pageCount Int?, ocrUsed Boolean @default(false),
// textChars Int?, processingError String?  (fileUrl stops being used)
// User also gets: digestMode String @default("FULL")  // FULL | COUNT_ONLY | OFF (P10)
// DigestLog(userId, day, kind) with @@unique([userId, day, kind]) stops duplicate digests (P10)
```

Add the matching relation fields on `User` (`matters`, `hearings` aren't needed there, so keep them minimal). Run `npx prisma format` after each change.

## 5. AI layer (P05)

| Task | Model | Why | Rough cost per call |
|---|---|---|---|
| Research answer | Claude Haiku 5.5 | Short answers from retrieved sections | ~₹0.08 |
| Document analysis (per part) | Claude Haiku 5.5 | Bulk reading | ~₹0.3 for 30 pages |
| Draft generation | Claude Sonnet 5.5 | Quality matters most here | ~₹4 |
| Fallback when the provider is down | Clear "try again" message (and a second provider later) | Never silently switch to a trial API | — |

Rough costs assume Anthropic's published prices on 18 Dec 2026 (Haiku 5.5: $0.10 in / $0.50 out per million tokens for prompts under 100k; Sonnet 5.5: $2 / $10) at ₹88 per dollar. Model names live in environment variables: `AI_MODEL_FAST`, `AI_MODEL_DRAFT`.

**Rules the AI layer enforces in code, not in prompts:**
- Caps are checked before every call (plan limits plus a global daily rupee ceiling, `AI_DAILY_BUDGET_INR`).
- Retrieved text and uploaded documents are wrapped as data. The system prompt says instructions inside them must be ignored, and the model has **no tools**, so a malicious document can't make it do anything.
- Citations are verified against retrieved chunk metadata (`act`, `section`); unverified ones are removed and the answer says so.
- No retrieval hit above the threshold → "No source found", with no model call.
- Logs record tokens, cost, model and latency, never the prompt or document text.
- Client phone numbers and names in matters are never sent to the model unless the lawyer puts them in the facts box.

## 6. Search over the statutes (P06)

- The `IngestionStatus` table decides which namespaces are live (stage `INGESTED`). Retrieval queries all of them and merges by score; keyword routing only boosts, it never excludes.
- Each chunk is one section. Its metadata: `act`, `act_short` (BNS, IPC…), `section`, `title`, `effective_from`, `effective_to`, `source_url`, `source_sha256`.
- The new criminal laws took effect on 1 Jul 2024. When a question cites an old section, the answer shows the mapped new section (P07) and says which law applies depends on the date of the offence or proceeding.

## 7. Security design (details and tests in `04-SECURITY-VERIFICATION.md`)

| Area | Design |
|---|---|
| Login | Access token for 15 minutes, kept in browser memory only. Refresh token in an `httpOnly; Secure; SameSite=Strict` cookie scoped to `/api/v1/auth`, rotated on every use; reuse of an old token revokes the whole family. `tokenVersion` on User revokes all sessions. |
| Permissions | `lib/authz.js#assertOwner` used everywhere; services always filter by `userId`; unknown or foreign IDs return 404, not 403. |
| Inputs | express-validator or zod on every route: IDs must be UUIDs, dates ISO, lengths capped. |
| Outputs | Markdown rendered without raw HTML; generic errors in production; no stack traces. |
| Rate limits | `trust proxy` = 1; per-IP limits on `/auth/*`; per-user limits on everything else; AI caps on top. |
| Secrets | Render environment variables only; `.env` never committed; gitleaks in CI and pre-commit. |
| Files | Magic-byte check, 10 MB and page limits, private R2 bucket, 5-minute signed links issued after an ownership check. |
| Logs | JSON with a request ID; authorization headers, cookies, emails, phone numbers and document text removed. |
| Headers | Helmet; API `default-src 'none'`; frontend CSP allows only its own origin, the API, Razorpay checkout and PostHog. |
| Audit log | Admin actions, manual payment approvals, data exports and deletions, plan changes. |

## 8. Where data lives

| Data | Where | Region | Notes |
|---|---|---|---|
| Accounts, matters, hearings, drafts, usage | Render Postgres | Oregon, US | Point-in-time recovery on paid plans; weekly encrypted dump to R2 |
| Uploaded documents, templates, exports | Cloudflare R2 | Choose the Asia-Pacific location hint | Private; deleted with the account |
| Statute sections (public law, no user data) | Pinecone | Provider region | Contains no personal data |
| Prompts and outputs in transit | Anthropic API | US processing | List it in the sub-processor page; record its data-retention terms |
| Email | Resend | US | Digest contains matter titles: let lawyers choose "titles only" or "count only" |
| Payments | Razorpay | India | No card or bank data touches our servers |
| Errors and analytics | Sentry, PostHog | US/EU | Personal data removed before sending; analytics only with consent |

Being honest about this table matters: say "stored in the US" in the privacy policy. "Stored in India" becomes true only after the AWS move.

## 9. Environments and deploys

| | Local | Staging | Production |
|---|---|---|---|
| API | `npm run dev` | Render free web service | Render Starter (always on) |
| Database | Docker Postgres | Render free Postgres (expires every 30 days; recreate it, that's fine for staging) | Render Basic-256mb |
| Frontend | Vite dev server | Render static site (staging) | Render static site or Vercel Pro |
| Branch | any | `main` auto-deploys | `release` branch; you promote by merging `main` into `release` after smoke tests pass |
| Keys | test keys only | test keys (Razorpay test mode) | live keys, only in Render |

Migrations run as Render's pre-deploy command (`npx prisma migrate deploy`), not in the build step, so a database problem can't half-deploy the app.

## 10. Feature flags (environment variables)

`FEATURE_MARKETPLACE=false`, `FEATURE_ORGS=false`, `FEATURE_CITIZEN_CHAT=false`, `FEATURE_COURT_DATA_API=false`, `FEATURE_GATEWAY_PAYMENTS=false` (turn on after Razorpay approval), `FEATURE_HINDI_UI=true`.

When a flag is false, the matching backend routes return 404 and the frontend hides the links. Both checks, not just the frontend.

## 11. How far this setup goes

- **Handles:** the beta and the first few hundred paying lawyers on Starter (512 MB, 0.5 CPU) plus Basic-256mb Postgres.
- **First bottlenecks, in order:**
  1. OCR CPU: move it to a Render background worker.
  2. Concurrent streaming answers: upgrade to Standard.
  3. Database connections: Basic-1gb plus Prisma connection limits.
  4. Pinecone free-tier limits.
- **Watch these numbers weekly:** p95 response time, CPU and memory in the Render metrics, database connections, AI spend per active user.

## 12. When to move to AWS Mumbai

Move when any one of these happens:
1. A paying firm or company asks in writing for India-only storage.
2. Client documents become the main thing NyayAI stores.
3. DPDP duties begin (May 2027) and you want India-region storage and logs. CERT-In also expects ICT logs to be kept in India for 180 days, which this setup doesn't do: treat it as a known gap.
4. AWS credits are approved.

**How to move:** one planned migration, using the design in the long-term architecture doc:
- server → ECS
- Postgres → RDS/Aurora
- vectors → OpenSearch or pgvector
- models → Bedrock's India region
- files → S3 Mumbai

Not piecemeal. The interfaces in section 3 (`services/ai`, `services/documents/storage.js`, `services/retrieval`) are the seams that make it a swap.
