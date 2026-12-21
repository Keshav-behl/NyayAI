# Product and UX design

## 1. Who it's for

**Main persona: Adv. Rohit, district-court litigator, Karnal.**
- 3–15 years in practice.
- 40–120 active matters: family, cheque-bounce (NI Act s.138), property, some bail.
- 6–15 hearings a day across 3–4 courtrooms.
- Keeps dates in a paper diary and WhatsApp; a clerk or junior writes up next dates.
- Drafts in English; clients speak Hindi or Haryanvi.
- Uses an Android phone in court, a laptop at the chamber in the evening.
- Pays for Indian Kanoon or SCC Online only if the chamber does; has ChatGPT on the phone.

**Jobs to be done (in the order they matter to him):**
1. "Tell me tonight what I have tomorrow, and don't let me miss a date."
2. "After the hearing, let me note the next date in seconds, then tell the client."
3. "Give me a first draft in *my* format so I only fix facts."
4. "Answer 'which section' questions with the section text I can rely on, old and new law."

Your co-founder checks these four against the interviews. Change the order if the lawyers say otherwise.

## 2. Design principles

1. **Phone first.** Every daily action works one-handed on a 360 px wide Android screen over slow 4G.
2. **Three taps to tomorrow's list,** from opening the app.
3. **Plain words.** "Next date", not "hearing lifecycle event".
4. **Show the source.** Every legal statement shows the Act and section, linked to the text.
5. **Never pretend.** No numbers on any page without evidence. AI output is always labelled as a draft to review.
6. **Fast on bad networks.** Skeleton screens, optimistic updates for "next date", retry on reconnect.

## 3. Navigation

Bottom navigation on phones, a left sidebar on desktop:

| Tab | Purpose |
|---|---|
| **Today** (home after login) | Today / Tomorrow / This week, grouped by court |
| **Matters** | Search, filter, add, import |
| **Draft** | Drafting studio, templates, clause library |
| **Ask** | Research with citations and old-to-new section mapping |
| **More** | Documents, billing, settings, help, legal pages |

Hidden while their feature flags are off: Lawyers, Consultations, Organisations.

## 4. Key screens (phone wireframes)

**Today**
```
┌──────────────────────────────┐
│ Today · Fri 8 Jan     [+ ]   │
│ ┌ Tomorrow (6) ─────────────┐│
│ │ Civil Judge Jr Div, Ct 3  ││
│ │ ▸ Sharma v. Sharma        ││
│ │   Evidence · [Next date ▸]││
│ │ ▸ State v. Kumar          ││
│ │   Bail · [Next date ▸]    ││
│ │ JMIC Karnal, Ct 7         ││
│ │ ▸ ABC Traders v. Singh    ││
│ │   138 NI · Arguments      ││
│ └───────────────────────────┘│
│ This week (14)            ▾  │
├──────────────────────────────┤
│ Today Matters Draft Ask More │
└──────────────────────────────┘
```

**Next-date sheet** (opens over Today; two taps plus a date)
```
┌──────────────────────────────┐
│ Sharma v. Sharma             │
│ What happened today?         │
│ (Adjourned)(Evidence)(Args)  │
│ (Order reserved)(Disposed)   │
│ Next date:  [ 22 Jan 2027 ▾] │
│ Purpose:    [ Evidence     ] │
│ Note (optional) [          ] │
│ [ Save ]   [ Save & share ▸ ]│
└──────────────────────────────┘
```
"Save & share" opens WhatsApp with: *"Sharma v. Sharma: next date 22 Jan 2027 before Civil Judge (Jr. Div.), Karnal. Purpose: Evidence. – Adv. Rohit"*. The lawyer edits it before sending; we never send messages ourselves.

**Matter detail**
- Header: title, court, case number, CNR, stage.
- Timeline of hearings (date · purpose · outcome).
- Buttons: [Draft for this matter] [Share next date] [Edit].
- Notes section.

**Drafting studio**
1. Pick a template (starter or their own uploaded Word file).
2. Pick a matter; known facts fill in automatically.
3. Facts form: only the template's fields; required fields marked.
4. Generate: streaming progress ("finding the law… writing grounds…").
5. Review screen:
   - the draft, with `[[TO FILL]]` highlighted in amber
   - a citations panel, each citation with ✓ verified or ✕ removed
   - an "AI-generated draft: review before filing" banner
6. Export to Word. Save paragraphs to the clause library.

**Ask (research)**
- Question box with example prompts.
- Answer cards with section chips (e.g. **BNS 103** ← IPC 302).
- "No source found in NyayAI's statute library" state with a link to search Indian Kanoon.
- Thumbs up/down on every answer.

**Onboarding (first 3 minutes)**
1. Phone or email, password.
2. "Are you an advocate?" plus an optional Bar Council enrolment number (asked, not verified, for now).
3. Consent screen (Terms and Privacy; a separate opt-in for AI processing of uploaded documents).
4. "Add your first matter" or "Import from Excel" (with a column-mapping preview).
5. Done: Today screen with a 3-item checklist (add a matter, record a next date, try a draft).

**Billing:** current plan, renewal date, usage today against the limits, upgrade, cancel at period end, receipts.

## 5. Design system

Keep the existing editorial brand for public pages (serif headings, gold accent). The app itself uses a **light theme by default** (readable in daylight in court), with dark mode as an option.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #FAFAF7 | #0F1115 | page |
| `--surface` | #FFFFFF | #171A21 | cards, sheets |
| `--text` | #16181D | #ECEDEF | body |
| `--muted` | #5B616E | #A3A9B6 | secondary text |
| `--brand` | #8A6A1F (gold, darkened for contrast) | #D4AF5A | links, primary actions |
| `--ok` | #1F7A4D | #4CC38A | verified citations |
| `--warn` | #9A6700 | #E3B341 | `[[TO FILL]]`, near limits |
| `--danger` | #B42318 | #F97066 | destructive actions, errors |

- **Type:** Inter (or system UI) for the app, 16 px body minimum, 14 px for secondary text; serif only for public page headings. Use Noto Sans Devanagari for Hindi.
- **Spacing:** 4-pt scale (4, 8, 12, 16, 24, 32).
- **Radius:** 10 px for cards, 999 px for chips.
- **Components (build once in `frontend/src/components/ui/`):**
  - Button (primary, secondary, ghost, danger), IconButton
  - Input, Textarea, Select, DatePicker (native date input on mobile), Checkbox, Toggle
  - Card, Chip, Badge, Banner, Toast
  - Sheet (bottom on mobile, side on desktop), Modal
  - BottomNav, Sidebar, PageHeader
  - EmptyState, Skeleton, ErrorState
  - CitationChip, UsageMeter

## 6. Words on screen

- **Truth rule:** any number, certification, customer name or "audited" claim needs evidence stored in `docs/evidence/` before it ships. P01 removes everything that fails this.
- **Labels:** "AI-generated draft: review before filing." "Not legal advice. NyayAI is a research and drafting aid for advocates."
- **Errors say what to do:** "Couldn't save the next date. You're offline: we'll retry when you're back."
- **Hindi:** toggle in settings; translate the 40 most-used labels (navigation, next-date sheet, buttons, empty states). Legal content stays in the language it was written in.

## 7. Accessibility and performance budgets

- WCAG AA contrast; visible focus rings; every input has a label; tap targets at least 44×44 px.
- `lang="hi"` on Hindi strings; dates shown as `22 Jan 2027`, never ambiguous formats.
- Initial JavaScript under 250 KB gzipped; routes lazy-loaded; `react-markdown` loaded only on Ask.
- Largest contentful paint under 2.5 s on a mid-range Android over slow 4G (test with Lighthouse mobile; aim for 85+).

## 8. Lawyer interview guide (watch, don't demo): 30 minutes

Rules:
- Don't pitch.
- Don't show NyayAI until the last 5 minutes.
- Ask for stories, not opinions.
- Write down exact words.

1. Walk me through yesterday from when you reached court. (Watch for: how dates get recorded.)
2. Show me your diary or wherever you keep dates. Take a photo if they allow it.
3. When did you last nearly miss a date or a filing? What happened?
4. How do clients find out their next date today? Who tells them?
5. Last time you drafted something: what was it, where did you start, and how long did it take?
6. Do you reuse old drafts? Where are they kept?
7. When you need to check a section, where do you look? IPC or BNS: how do you handle the switch?
8. What do you pay for today (software, clerk, research database)? How much a month?
9. If a tool did [the thing they complained about most], what would that be worth to you per month?
10. Who else in your bar should I talk to?

Last 5 minutes: show the Today board on staging and ask, "What would stop you using this tomorrow?"

**After each interview:**
- Write 5 bullets in `docs/interviews/YYYY-MM-DD-initials.md`.
- Tag the pains (DATES, CLIENT-UPDATES, DRAFTING, RESEARCH, BILLING, OTHER).
- Count the tags after interviews 5 and 10.

## 9. Usability test for beta (15 minutes, on their own phone)

Give them tasks, not instructions, and stay silent. Note the time taken, wrong taps, words that confused them.
1. "Add one of your real matters."
2. "You just came out of that hearing; it's adjourned to next Thursday. Record it and tell the client."
3. "Make a first draft of [their most common document] for that matter."
4. "Find what section of the new law replaced IPC 420."
5. "Where would you see what you're paying?"

Pass mark: each task done without help in under 2 minutes. Anything slower goes to the top of the next day's fix list.
