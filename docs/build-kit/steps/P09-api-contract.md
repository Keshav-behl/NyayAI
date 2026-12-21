# P09 · The API contract (where Claude Code's work meets Codex's)

| | |
|---|---|
| **Day** | Wed 23 Dec (Day 6) |
| **Build** | Claude Code `cc/p09-openapi` |
| **Approve** | Codex (as the frontend's owner) and you |
| **Your time** | ~1 h |

**Why:** the two agents build backend and frontend on the same days. A written contract (OpenAPI) plus a mock server lets Codex build screens before the endpoints exist, and turns "it doesn't match" into a failing test.

---

## BUILD PROMPT (paste into Claude Code)

```
Task: write backend/openapi.yaml (OpenAPI 3.1) for NyayAI's v1 API and a mock
server. Branch: cc/p09-openapi. Read docs/build-kit/02-ARCHITECTURE.md
sections 2–4 and docs/build-kit/03-DESIGN.md section 4. Plan first.

Conventions (write them in the spec's info.description):
- Base path /api/v1. JSON only. Auth: Bearer access token; refresh via the
  nyay_rt cookie at /auth/refresh (header X-Requested-With: nyayai).
- Errors: {"error": {"code": "SNAKE_CASE", "message": "..."}}. Codes:
  VALIDATION_ERROR (400), UNAUTHENTICATED (401), FORBIDDEN (403),
  NOT_FOUND (404, also for other users' records), CONFLICT (409),
  CAP_REACHED (429, with resetsAt), AI_UNAVAILABLE (503).
- IDs are UUIDs. Court dates are "YYYY-MM-DD" (IST calendar dates).
  Timestamps are ISO 8601 UTC. Money is integer paise.
- Lists use cursor pagination: ?cursor=&limit= (max 50) → {items, nextCursor}.

Endpoints (schemas for every request and response, with examples):
- Me: GET /me; GET /me/usage; POST /me/export → {downloadUrl};
  DELETE /me (body: password) → 202.
- Matters: GET /matters?status=&q=&cursor=; POST /matters;
  GET/PATCH/DELETE /matters/{id}.
- Hearings: GET /hearings?from=&to= (grouped-friendly: include matter title
  and court); POST /matters/{id}/hearings; PATCH/DELETE /hearings/{id};
  POST /hearings/{id}/next {outcome, nextDate, purpose?, note?} →
  {closed, next, shareText, whatsappUrl}.
- Import: POST /matters/import/preview (multipart .xlsx or .csv) →
  {uploadId, columns, sampleRows, suggestedMapping};
  POST /matters/import/commit {uploadId, mapping} → {created, skipped, errors}.
- Calendar: POST /calendar/token → {url} (rotates);
  GET /calendar/{token}.ics (public capability URL, text/calendar).
- Templates: GET /templates; POST /templates (multipart .docx) →
  {id, placeholders}; DELETE /templates/{id}.
- Drafts: POST /drafts {templateId, matterId?, facts} (server-sent events:
  progress, fields, citations, done); GET /drafts?matterId=; GET /drafts/{id};
  PATCH /drafts/{id} {fields}; POST /drafts/{id}/export → {downloadUrl}.
- Clauses: GET /clauses; POST /clauses; DELETE /clauses/{id}.
- Research: POST /chat (server-sent events: token, citations, done,
  no_source); GET /chat/conversations; GET /chat/conversations/{id}.
- Mapping: GET /legal/map?act=&section=.
- Documents: POST /documents (multipart); GET /documents;
  GET /documents/{id}; GET /documents/{id}/download → {url};
  POST /documents/{id}/analyze {type}; GET /analyses/{id}; DELETE /documents/{id}.
- Billing: GET /billing/plans; GET /billing/subscription;
  POST /billing/manual-upi {planId, utr}; POST /billing/checkout {planId} →
  {subscriptionId, keyId}; POST /billing/cancel; GET /billing/payments.
  Document POST /billing/webhook as server-to-server only (not for the app).
- Admin: GET /admin/payments/pending; POST /admin/payments/{id}/approve;
  POST /admin/payments/{id}/reject.
- Consent: GET /consents; POST /consents {purpose, version};
  DELETE /consents/{purpose}.
- Feedback: POST /feedback {targetType, targetId, rating, reason?}.
- Existing auth routes, documented with the cookie behaviour from P03.

Also:
1. npm script "mock": `prism mock backend/openapi.yaml -p 4010`
   (@stoplight/prism-cli as a devDependency).
2. npm script "lint:api": spectral lint (@stoplight/spectral-cli) with a small
   ruleset: every operation has an operationId, auth, error responses and
   examples.
3. A Jest helper backend/src/__tests__/helpers/contract.js that validates a
   response against the spec (e.g. jest-openapi), for Codex to use in
   integration tests.
Mark not-yet-built endpoints with x-status: planned.
```

## APPROVAL PROMPT (paste into Codex, on branch `cc/p09-openapi`)

```
Review backend/openapi.yaml as the frontend's owner. You did not write it.
1. Can every screen in docs/build-kit/03-DESIGN.md section 4 be built from
   these endpoints without extra calls or missing fields (Today grouped by
   court, the next-date sheet, the import wizard, the drafting studio, billing
   with usage)? List anything missing.
2. Are error codes and pagination consistent everywhere?
3. Does `npm run mock` serve realistic examples you can build against?
4. Security: no endpoint lets the client set prices, owners, roles or plan
   status; the ICS URL is a revocable capability; downloads return short-lived
   URLs, not files from public paths.
Output: requested changes, then APPROVE or REQUEST CHANGES. Do not edit.
```

## Done when
- [ ] The spec is merged; `npm run lint:api` passes; `npm run mock` serves every endpoint.
- [ ] Codex has approved it.
- [ ] From now on, any API change edits `openapi.yaml` in the same PR, and integration tests check responses against it.
