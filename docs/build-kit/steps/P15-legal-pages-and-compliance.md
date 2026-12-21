# P15 · Legal pages, consent, data export and deletion

| | |
|---|---|
| **Day** | Tue 29 Dec (Day 12) |
| **Build** | Claude Code `cc/p15-compliance` (backend and policy text in `docs/legal/`) · Codex `cx/p15-legal-pages` (pages and consent screens) |
| **Review** | **co-founder** reads every word (2 h); each agent verifies the other |
| **Your time** | ~2 h |

**Why now:**
- Razorpay asks for Terms, Privacy and Refund pages before approving the account.
- The DPDP Rules' main duties start in May 2027; building consent and deletion now is cheaper than retrofitting.
- Lawyers will ask where their clients' documents go.

---

## BUILD PROMPT · backend and text (paste into Claude Code)

```
Task: compliance features and plain-language policy drafts. Branch:
cc/p15-compliance. The co-founder (an advocate) will review all text; write
clearly, no padding. Plan first.

Policy drafts in docs/legal/ (Markdown, each with a version and date):
1. terms.md: who may use NyayAI (advocates and their staff); the service
   is a research and drafting aid, not legal advice; the user stays
   responsible for anything filed or sent; acceptable use; fees, renewals and
   cancellation; limits of liability; governing law and courts (co-founder to
   choose); contact.
2. privacy.md (DPDP Act 2023 and Rules): what we collect (account, matters,
   hearings, drafts, uploaded documents, usage, payments); why; legal basis
   (consent and contract); where it's stored (Render, US; Cloudflare R2;
   Anthropic API processing in the US) and the sub-processor list; retention
   (account data while active, deleted within 30 days of account deletion;
   backups expire within 30 days; logs 180 days); rights (access, correction,
   erasure, grievance, nominate, withdraw consent) and how to use them; the
   grievance officer's name and email with a response time; children's data
   (not for under-18s).
3. refund.md: cancellation at period end; refunds for the first payment
   within 7 days on request; how to ask; timelines.
4. ai-use.md: which AI provider; that prompts and documents are sent for
   processing; no training on user data by us; outputs can be wrong; labels on
   AI-generated drafts; how citations are checked.
5. subprocessors.md: Render, Cloudflare (R2, DNS), Anthropic, Pinecone (no
   personal data), Resend, Razorpay, Sentry, PostHog (only with consent),
   UptimeRobot, with purpose and region.

Backend:
6. Schema: Consent from 02-ARCHITECTURE section 4.
7. Signup requires consent to TERMS_PRIVACY (version recorded). Uploading or
   analysing documents requires AI_DOCUMENTS consent (409 CONSENT_REQUIRED
   otherwise). ANALYTICS is optional. Withdrawing AI_DOCUMENTS stops new
   analysis.
8. POST /me/export: a background job builds a ZIP of JSON files (profile,
   matters, hearings, drafts metadata, templates metadata, conversations,
   consents, payments) plus the user's R2 files; stored in R2 for 24 hours;
   the response is a signed URL emailed to the user.
9. DELETE /me (password re-entry): marks the account for deletion, revokes
   sessions, deletes all rows and R2 objects (via deleteAllForUser from P12)
   within 30 days through a daily job; keeps only payment records required by
   law (amount, date, reference, no documents). Audit-log both.
10. Unit tests: consent gates, export completeness (every user-owned table
    included; add a test that fails if a new user-owned model is added without
    being exported), deletion removes everything except the kept payment
    fields.
```

## BUILD PROMPT · pages and consent screens (paste into Codex)

```
Task: render the legal pages and consent screens. Branch: cx/p15-legal-pages.
1. Routes /legal/terms, /legal/privacy, /legal/refund, /legal/ai-use,
   /legal/subprocessors rendering the Markdown from docs/legal/ at build time
   (no raw HTML); links in the footer, at signup and in Settings.
2. Signup: an unticked checkbox "I agree to the Terms and Privacy Policy"
   (required) → POST /consents. Before the first upload: a clear screen
   explaining that documents are sent to the AI provider for analysis, with a
   consent button (AI_DOCUMENTS). Settings → Privacy: see and withdraw
   consents; export my data; delete my account (password re-entry, clear
   warning).
3. A cookie/analytics notice: analytics are off until the user opts in
   (ANALYTICS consent).
4. Playwright: signup without the checkbox is blocked; an upload without
   AI_DOCUMENTS consent shows the consent screen; export and delete flows work
   on staging.
```

## Co-founder review (2 hours)
- [ ] Read every page. Fix anything a lawyer or the Bar Council would object to.
- [ ] Name the grievance officer (one of you) and a response time.
- [ ] Choose the governing law and jurisdiction clause.
- [ ] Confirm the product's positioning: a tool for advocates, not a service to the public, with no promotion or ranking of lawyers.
- [ ] Separately, ask the State Bar Council about his own role (see the founder review in the gstack doc).

## VERIFY PROMPTS
- **Codex verifies `cc/p15-compliance`:** use the per-PR security prompt (`04` §4) and audit section 9 (data protection). Also check that a new user-owned model added in a scratch commit makes the export-completeness test fail.
- **Claude Code verifies `cx/p15-legal-pages`:** the pages render without raw HTML; consents can't be skipped by calling the next screen's URL directly; analytics stay off until consent.

## Done when
- [ ] All five policies are live and reviewed.
- [ ] Consent is recorded with versions.
- [ ] Export and deletion work end to end on staging, including R2 files.
- [ ] The Razorpay application can link to Terms, Privacy and Refund.
