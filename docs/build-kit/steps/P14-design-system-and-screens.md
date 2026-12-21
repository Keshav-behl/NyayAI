# P14 · Design system and screens

| | |
|---|---|
| **Days** | Wed 23 Dec (Day 6) part 1 · Thu 24 Dec (Day 7) part 2 · Wed 6 Jan (Day 20) speed pass · Sat 9 Jan (Day 23) public pages |
| **Build** | Codex: `cx/p14-ui-foundation`, `cx/p14-app-screens`, `cx/p14-perf`, `cx/p14-public-pages` |
| **Verify** | Claude Code |
| **Your time** | ~1 h per part, mostly looking at screenshots on your phone |

Source of truth: `docs/build-kit/03-DESIGN.md`. Keep the editorial brand for public pages; the app is light by default, with dark mode as an option.

---

## BUILD PROMPT · part 1: foundation (paste into Codex)

```
Task: the design system and app shell. Branch: cx/p14-ui-foundation. Read
docs/build-kit/03-DESIGN.md sections 2, 3, 5 and 7. Plan first.

1. Tokens as CSS variables (light and dark) and wired into tailwind.config.js
   (colors, radius, spacing, type scale). Inter/system UI for the app; Noto
   Sans Devanagari for Hindi strings; serif only for public headings.
2. frontend/src/components/ui/: Button (primary, secondary, ghost, danger),
   IconButton, Input, Textarea, Select, DateField (native date input),
   Checkbox, Toggle, Card, Chip, Badge, Banner, Toast, Sheet (bottom on mobile,
   side on desktop), Modal, EmptyState, Skeleton, ErrorState, PageHeader,
   CitationChip, UsageMeter. Accessible (labels, focus rings, roles,
   keyboard), 44 px minimum tap targets.
3. App shell: BottomNav on screens under 768 px (Today, Matters, Draft, Ask,
   More) and a Sidebar on desktop; routes lazy-loaded with React.lazy; the
   flagged-off pages stay hidden (P01 flags).
4. i18n: a small string table (en, hi) for the 40 most-used labels listed in
   frontend/src/i18n/README.md; a settings toggle; lang="hi" on Hindi text.
5. A /dev/ui page (only in development builds) showing every component in
   light and dark.
6. Vitest snapshot or behaviour tests for Button, Sheet and DateField.
Screenshots of /dev/ui at 360x800 and 1440x900 in the PR.
```

## BUILD PROMPT · part 2: app screens (paste into Codex)

```
Task: build the app screens from docs/build-kit/03-DESIGN.md section 4,
against backend/openapi.yaml (use `npm run mock` until endpoints exist).
Branch: cx/p14-app-screens. For Today, Matters, the next-date sheet and the
import wizard, follow the detailed frontend prompt in steps/P10 (wiring to
the real API happens there on Day 8); the Draft studio's details are in P11
and Billing's in P13. Build their shells here so navigation works end to end.
Screens: Today, Matters (list, detail, add/edit), Next-date sheet, Import
wizard (P10), Draft studio shell (P11 fills it), Ask (research: chat with
citation chips, the "No source found" state with the Indian Kanoon link, and
a Section finder box using GET /legal/map), Documents (list, upload, status
polling, analysis view), More (Billing from P13, Settings, Help, Legal pages,
Log out), Onboarding (3 steps from design section 4, with a checklist on Today).
Each screen has loading, empty, error and offline states. Optimistic updates
only for next date. Feedback thumbs on answers and drafts (POST /feedback).
Playwright: one test per screen that it renders on the Pixel 7 profile with
no console errors.
```

## BUILD PROMPT · speed pass (Day 20)

```
Task: make it fast on a mid-range Android phone over slow 4G.
Branch: cx/p14-perf.
1. Measure first: Lighthouse mobile on Today, Ask and Pricing; bundle report
   (rollup-plugin-visualizer). Put the numbers in the PR.
2. Targets: initial JS under 250 KB gzipped; largest contentful paint under
   2.5 s; Lighthouse performance 85+ and accessibility 95+.
3. Typical fixes: lazy-load react-markdown and the draft studio; remove
   unused dependencies; preload the Inter subset; cache GET /hearings with
   stale-while-revalidate in memory; avoid layout shifts with skeletons.
4. Re-measure and attach the before and after numbers.
```

## BUILD PROMPT · public pages (Day 23)

```
Task: final public pages. Branch: cx/p14-public-pages.
1. Home: what NyayAI does for a district-court advocate (Today board,
   drafting in your format, statute research with citations, documents), who
   it's for, "In beta", the founding-member offer (₹499/month or ₹4,999/year
   until 31 Jan 2027, first 50), and links to legal pages. No numbers or
   claims without evidence in docs/evidence/ (ask the human if unsure).
2. Pricing: plans from GET /billing/plans (no hard-coded prices), FAQs
   (cancellation, refunds, data location: "stored in the US today", AI use).
3. Help page: 8 short how-tos with screenshots (add a matter, import a diary,
   record a next date, share with a client, subscribe in your calendar, make a
   draft, upload your format, ask a question).
4. If the human recorded a real demo video, embed it as a self-hosted MP4 in
   R2 with a poster image. Otherwise there is no demo link.
5. The e2e forbidden-claims test (P04) passes.
```

## VERIFY PROMPT (paste into Claude Code, on any P14 branch)

```
Verify this UI branch. You did not write it.
1. Security: no dangerouslySetInnerHTML or rehype-raw; user text (matter
   titles, notes, template names, drafts, answers) is escaped; external links
   use rel="noopener noreferrer"; no secrets or keys in the bundle (grep the
   built dist/ for "sk_", "rzp_live", "AKIA", "-----BEGIN").
2. Accessibility: run axe (e.g. @axe-core/playwright) on each screen; zero
   serious or critical issues; keyboard-only navigation works on Today and the
   next-date sheet.
3. Claims: every public number or claim has evidence in docs/evidence/.
4. Performance (perf branch only): the before/after numbers are real and meet
   the targets.
Output: findings table, then APPROVE or BLOCK. Do not edit files.
```

## Done when
- [ ] Every screen works at 360 px and 1440 px, light and dark.
- [ ] axe reports no serious issues.
- [ ] Lighthouse mobile scores 85+ for performance.
- [ ] Public pages contain only provable claims.
