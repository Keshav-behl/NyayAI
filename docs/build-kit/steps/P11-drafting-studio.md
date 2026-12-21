# P11 · Drafting studio: first drafts in the lawyer's own format

| | |
|---|---|
| **Days** | Sun 27 Dec (Day 10) backend part 1 · Mon 28 Dec (Day 11) backend part 2 and frontend |
| **Build** | Claude Code `cc/p11-drafting` (backend) · Codex `cx/p11-studio` (frontend) |
| **Verify** | each verifies the other; **co-founder** signs off on legal quality |
| **Needs first** | P12 part 1 merged (R2 storage service), P05, P06 |
| **Your time** | ~4 h |

## Before you start (co-founder)

Five starter templates as Word files. Mark every part that changes with `{{placeholders}}`, for example `{{client_name}}`, `{{court}}`, `{{case_number}}`, `{{facts}}`, `{{grounds}}`, `{{prayer}}`, `{{date}}`, `{{place}}`. Suggested set (he confirms the sections):
1. Application for adjournment
2. Reply to a legal notice
3. Complaint under s.138 Negotiable Instruments Act
4. Bail application under BNSS (s.480 or s.483, co-founder to confirm)
5. Application for maintenance under BNSS s.144 (formerly CrPC s.125, co-founder to confirm)

---

## BUILD PROMPT · backend (paste into Claude Code)

```
Task: drafts that fill the lawyer's own Word format from a matter's facts,
citing only law we actually retrieved. Branch: cc/p11-drafting. Follow
backend/openapi.yaml. Plan first.

1. Schema: Template, Draft, DraftStatus, ClauseSnippet from
   docs/build-kit/02-ARCHITECTURE.md section 4.
2. Templates (services/drafting/templates.js):
   - Upload: .docx only (magic bytes PK + [Content_Types].xml check; reject
     .docm and anything with macros or external relationships). Max 2 MB.
     Zip-bomb guard: refuse if total uncompressed size > 20 MB or > 500
     entries.
   - Store the original privately in R2 via services/documents/storage.js
     (from P12). Key: t/<ownerId>/<templateId>.docx.
   - Detect placeholders with docxtemplater + pizzip using {{ }} delimiters;
     save [{key, label, type: text|longtext|date, required}]. Keys named
     facts, grounds, prayer or *_text are "narrative" (AI-written); the rest
     are filled from the matter or the facts form.
   - Starter templates have ownerId = null and are visible to everyone,
     editable by no one except admin seeding.
3. Generation (services/drafting/generate.js), task "draft" via services/ai:
   - Check the draft cap first (P05).
   - Inputs: template text (as plain text), matter fields, the lawyer's facts
     and notes, and retrieve() results for the legal grounds (P06).
   - The model must return ONLY JSON: {fields: {<narrativeKey>: string},
     citations: [{act, section}]}. Validate with zod; on invalid JSON retry
     once, then fail with a clear error.
   - Rules in the system prompt AND enforced in code: unknown facts become
     [[TO FILL]]; cite only retrieved sections (verify with
     services/retrieval/citations.js; strip and report the rest); never cite
     case law; write in the template's language (English by default; Hindi
     when asked).
   - Stream progress events: finding_law, writing, verifying, done.
4. Export (docxFill.js): fill the lawyer's template with docxtemplater
   (paragraph loops, line breaks preserved); set the file's core properties
   (description "AI-assisted draft: review before filing"); save to R2 at
   d/<ownerId>/<draftId>.docx; return a 5-minute signed URL. Filename:
   "<matter title> - <template name> - draft.docx" with unsafe characters
   removed.
5. Clauses: CRUD for ClauseSnippet (owner only), max 5,000 characters each.
6. Every query is owner-scoped; starter templates are read-only.
7. Unit tests: placeholder detection, JSON validation, citation stripping,
   [[TO FILL]] kept, export filename sanitising, zip-bomb refusal.
```

## BUILD PROMPT · frontend (paste into Codex)

```
Task: the drafting studio. Branch: cx/p11-studio. Follow
docs/build-kit/03-DESIGN.md section 4 (Drafting studio) and backend/openapi.yaml.
1. Draft tab: template picker (starter templates and "My templates"),
   upload a template (.docx) with a short guide on marking {{placeholders}}.
2. Matter picker that pre-fills known fields; a facts form generated from the
   template's placeholders (required fields marked).
3. Generate with streaming progress steps; show the cap and remaining drafts.
4. Review screen:
   - the filled fields, editable; [[TO FILL]] highlighted amber
   - a citations panel with ✓ verified or ✕ removed
   - a fixed banner "AI-generated draft: review before filing"
   - "Save paragraph to clause library"
   - an insert-from-library sidebar
5. Export to Word (opens the signed URL); drafts list per matter.
6. Thumbs up/down on each draft (P17 feedback endpoint).
7. Tests: Vitest for the facts form; Playwright: pick starter template → pick
   matter → generate (mocked AI) → edit a field → export.
```

## VERIFY PROMPTS
- **Codex verifies `cc/p11-drafting`:** use the per-PR security prompt (`04` §4), then add:
  ```
  Also: upload a .docm, a .docx with an external relationship, a zip bomb and
  a 3 MB file (all refused). User B can't use, read or export A's template or
  draft (404), including via a guessed storage key. A model reply citing an
  unretrieved section is stripped. A model reply that isn't JSON is retried
  once and then fails cleanly. Draft cap enforced.
  ```
- **Claude Code verifies `cx/p11-studio`:**
  ```
  Verify the drafting studio. You did not write it. No raw HTML rendering of
  draft text or template names; the banner is always visible on the review
  screen; export uses the server's signed URL; [[TO FILL]] can't be exported
  unnoticed (warn before export if any remain). Output findings, APPROVE or
  BLOCK.
  ```
- **Co-founder:** generate 10 drafts across the five templates using realistic dummy facts. Grade each: usable with light edits, needs heavy edits, or wrong. Beta waits until at least 7 of 10 are usable with light edits and none cites law wrongly.

## Done when
- [ ] A lawyer's own format, uploaded with placeholders, produces a usable first draft in under a minute.
- [ ] Every citation shown is verified; `[[TO FILL]]` marks every unknown fact.
- [ ] The co-founder's grading is recorded in `docs/evidence/draft-quality.md`.
