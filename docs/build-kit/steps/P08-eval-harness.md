# P08 · Accuracy test: a real number instead of "94% audited"

| | |
|---|---|
| **Days** | Tue 22 Dec (Day 5) build; Wed 30 Dec (Day 13) first full run; re-run after every retrieval change |
| **Build** | Codex `cx/p08-eval` |
| **Verify** | Claude Code (code) |
| **Questions** | **co-founder**: 25 by Day 5, 50 by Day 10 |
| **Your time** | ~1 h |

**Targets by Thu 7 Jan:**
- the right section in the top 5 results for 80% or more of questions
- 98% or more of shown citations verified
- zero invented sections in the co-founder's reviewed sample

---

## Question format (co-founder writes these in `eval/questions.yaml`)

```yaml
- id: q001
  question: "Punishment for murder under the new law?"
  language: en            # en | hinglish | hi
  category: criminal       # criminal | family | ni_act | civil | property | procedure
  expected:                # any one of these sections in the top 5 counts as a hit
    - {act: BNS, section: "103"}
  must_include: ["death", "imprisonment for life"]
  must_not_include: ["IPC 302 applies to offences after 1 July 2024"]
  author: co-founder
  notes: ""
```

**Mix:**
- 15 criminal (bail, cheating, cruelty, maintenance)
- 10 family
- 10 NI Act / cheque bounce and civil procedure
- 10 property and contract
- 5 written the way clients ask, in Hinglish

---

## BUILD PROMPT (paste into Codex)

```
Task: an accuracy test harness for NyayAI's research answers.
Branch: cx/p08-eval. Plan first.

1. eval/run.js: reads eval/questions.yaml; for each question calls the
   retrieval service and the answer endpoint (target: local | staging, chosen
   by flag; staging uses a dedicated test account whose token comes from env).
   Records per question: top-5 retrieved (act, section, score), whether an
   expected section is in the top 5, citations returned with verified flags,
   must_include / must_not_include results, latency, cost in paise.
2. Scores: retrieval hit@5, citation validity (verified / shown),
   must_include pass rate, "no source found" rate, average cost, p95 latency;
   also broken down by category and language.
3. Output: eval/reports/YYYY-MM-DD-HHMM.json and a Markdown summary with the
   20 worst questions (what was expected, what came back). Keep the last
   baseline in eval/reports/baseline.json.
4. CI: a nightly workflow against staging, and a PR check (local target with
   recorded fixtures) on PRs touching backend/src/services/retrieval/**,
   backend/src/services/ai/** or ingestion/**. Fail if hit@5 drops more than
   5 points below baseline or citation validity drops below 98%.
5. eval/README.md: how to add questions and run it.
Never print full answers in CI logs (they may be long); keep them in the
report artifact.
```

## VERIFY PROMPT (paste into Claude Code, on branch `cx/p08-eval`)

```
Verify branch cx/p08-eval. You did not write it.
1. Scoring maths: build three fake results by hand and check hit@5,
   citation validity and must_include pass rate match.
2. The PR check really fails when retrieval gets worse: temporarily break
   retrieval (return the wrong namespace) and confirm CI would fail.
3. No secrets in reports or logs; the staging token comes from env.
4. Reports list the worst questions with enough detail to fix them.
Output: findings table, then APPROVE or BLOCK. Do not edit files.
```

## How to use the results
- After each run, Claude Code takes the 20 worst questions and fixes retrieval or the corpus (missing Act, missing keyword boost, wrong chunk), then re-runs.
- The co-founder reads 10 random answers per run and marks each correct, partly correct or wrong. Wrong ones become new questions.
- Publish a score on the website only after the co-founder signs off, with the method and question count next to it. That replaces "94% audited" with something true.

## Done when
- [ ] 50 questions in the file; a baseline report saved.
- [ ] A nightly run against staging; the PR check blocks regressions.
- [ ] Targets met by Day 21, or a dated plan to meet them.
