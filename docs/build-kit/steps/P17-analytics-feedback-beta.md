# P17 · Learn what lawyers actually do (without spying on them)

| | |
|---|---|
| **Days** | Tue 29 Dec (Day 12) events, feedback and frontend Sentry · Fri 8 Jan (Day 22) founders' dashboard |
| **Build** | Codex `cx/p17-analytics` and `cx/p17-dashboard` (the dashboard's backend query route is Claude Code's: one small PR `cc/p17-metrics-api`) |
| **Verify** | Claude Code checks privacy; Codex checks the metrics route |
| **Your time** | ~1 h |

**Rule:** count actions, never contents. No names, emails, phone numbers, matter titles, notes, questions, answers or document text in any analytics event, and no session recording (these are lawyers' client files).

## Before you start (you)
- [ ] Create a PostHog project (EU or US cloud).
  - Put the project key in the frontend's environment as `VITE_POSTHOG_KEY` (Vercel now; the Render static site after P18).
  - Turn **session recording off** in the project settings.

---

## BUILD PROMPT · events, feedback, frontend Sentry (paste into Codex)

```
Task: privacy-safe analytics, feedback and frontend error tracking. Branch:
cx/p17-analytics. Plan first.

1. PostHog (posthog-js), loaded only after ANALYTICS consent (P15):
   - autocapture OFF, session recording OFF, no IP capture (set
     ip: false / property denylist)
   - distinct_id = the user's id hashed client-side with a per-app salt
     (never the email)
   - Events, with no free text: signup_completed, onboarding_step {step},
     matter_created {source: manual|import}, import_completed {rows},
     next_date_recorded {outcome}, share_clicked, calendar_subscribed,
     draft_generated {template_kind: starter|own}, draft_exported,
     answer_received {has_citations, no_source}, document_uploaded {type},
     analysis_completed, plan_viewed, payment_started {method},
     payment_succeeded {plan}, feedback_given {target, rating}.
   - A single track() helper with an allow-list of event names and
     property keys; anything else is dropped (unit-test this).
2. Feedback: thumbs up/down on answers, drafts and analyses → POST /feedback;
   a "What was wrong?" box (optional) stored ONLY in our database, never in
   PostHog.
3. Frontend Sentry (@sentry/react): same scrubbing rules Claude Code wrote in
   P16's PR; no request bodies; mask all input values; release = git SHA.
4. A "Help & support" item: WhatsApp support link (number from env), email
   link, and the help page.
5. Tests: the track() allow-list; no event fires before consent; Sentry
   beforeSend removes emails and text fields.
```

## BUILD PROMPT · metrics API (paste into Claude Code, Day 22)

```
Task: GET /api/v1/admin/metrics (SUPER_ADMIN only, audit-logged) returning
aggregate numbers from our database: signups per day, weekly active users
(any next_date or answer or draft in 7 days), activation funnel (signed up →
first matter → first next date → first draft), retention by signup week,
paying users by plan, AI cost per active user, top feedback reasons (counts
only). No per-user rows. Branch: cc/p17-metrics-api. Unit tests for each
aggregate.
```

## BUILD PROMPT · founders' dashboard (paste into Codex, Day 22)

```
Task: an admin-only "Founders" page using GET /admin/metrics: activation
funnel, weekly active users, retention table, paying users, AI cost per
active user, latest feedback counts. Hidden for non-admins; the API refuses
them too. Branch: cx/p17-dashboard.
```

## VERIFY PROMPTS
- **Claude Code verifies `cx/p17-analytics`:**
  ```
  Open the app with PostHog's debug mode and do every main action. Confirm:
  nothing is sent before consent; every event name and property is on the
  allow-list; no titles, notes, questions, answers, emails or phone numbers
  appear; session recording and autocapture are off; Sentry events are
  scrubbed. Output findings, APPROVE or BLOCK.
  ```
- **Codex verifies `cc/p17-metrics-api`:** admin-only, aggregate-only, no per-user personal data in the response, correct maths on fixture data.

## Beta program (you and your co-founder, Days 18–25)
- **Onboarding call** (15 minutes each, on their phone): create the account, import their diary (or add 5 matters), record one next date, make one draft in their format, subscribe the calendar.
- **WhatsApp group** for beta lawyers: share fixes and collect issues. Ask everyone to also use the in-app feedback, so it's counted.
- **Daily:** read all thumbs-down reasons; the worst three become tomorrow's fixes.
- **Weekly:** look at the funnel. Where do people stop?

## Done when
- [ ] The events fire only with consent and pass the privacy check.
- [ ] Feedback is stored and reviewed daily.
- [ ] The founders' dashboard shows the funnel.
