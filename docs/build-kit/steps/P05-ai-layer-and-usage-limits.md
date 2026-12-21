# P05 · One AI module: licensed provider, usage counted, hard limits

| | |
|---|---|
| **Day** | Mon 21 Dec (Day 4) |
| **Build** | Claude Code `cc/p05-ai-layer` |
| **Verify** | Codex (plus missing tests on `cx/p05-ai-tests`) |
| **Your time** | ~2 h |

**Why:**
- Generation currently goes to NVIDIA's hosted trial API (`backend/src/utils/claude.js` and `getNvidia()` in `chatController.js`). NVIDIA's API trial terms cover testing and evaluation, not production, and let NVIDIA use prompts and outputs. Client documents can't go there.
- There's no per-user limit, so one account could run up the bill.

## Before you start (you)
- [ ] Create an Anthropic API account for NyayAI.
  - Make two keys, `nyayai-staging` and `nyayai-prod`.
  - Set a monthly spend limit in the console (start at $25).
  - Put the keys in Render's environment variables for staging and production. Never paste them into chat.
- [ ] Check the current model IDs in Anthropic's docs. This kit assumes Claude Haiku 5.5 for routine work and Claude Sonnet 5.5 for drafting.
- [ ] Prices on 18 Dec 2026 (put these in `.env.example`):
  - Haiku 5.5: $0.10 per million input tokens, $0.50 per million output (prompts under 100k tokens)
  - Sonnet 5.5: $2 and $10

---

## BUILD PROMPT (paste into Claude Code)

```
Task: one AI module with a licensed provider, usage metering and caps.
Branch: cc/p05-ai-layer. Read docs/build-kit/02-ARCHITECTURE.md section 5.
Plan first.

1. backend/src/services/ai/:
   - index.js: generate({task, system, messages, userId, stream, maxTokens})
     plus estimateCost().
   - router.js: task → model from env. research_answer and doc_analysis →
     AI_MODEL_FAST; draft → AI_MODEL_DRAFT.
   - providers/anthropic.js using the existing @anthropic-ai/sdk dependency:
     streaming, prompt caching on the system block, timeouts (30 s; 60 s for
     drafts), one retry with jitter on 429 or 5xx.
   - providers/nvidia.dev.js: the old NVIDIA client, which throws at start-up
     if NODE_ENV=production.
   - pricing.js: prices per million tokens from env (AI_PRICE_FAST_IN,
     AI_PRICE_FAST_OUT, AI_PRICE_DRAFT_IN, AI_PRICE_DRAFT_OUT in USD) and
     USD_INR (default 88); returns paise (integers).
2. Schema (you own it): add UsageCounter and Plan from 02-ARCHITECTURE §4;
   seed the FREE plan with limits {answersPerDay: 10, draftsPerDay: 1,
   docAnalysesPerMonth: 3}.
3. backend/src/services/usage/:
   - counters.js: one row per user per IST day. Reserve atomically BEFORE the
     call with a conditional update (UPDATE ... SET answers = answers + 1
     WHERE user_id = $1 AND day = $2 AND answers < $limit RETURNING ...), so
     20 parallel calls can never pass the cap. Settle tokens and cost after
     the call; release the reservation if the provider fails.
   - caps.js: limits from the user's plan (everyone is FREE until P13).
   - Global ceiling: if today's total costPaise ≥ AI_DAILY_BUDGET_INR * 100,
     refuse new calls with a friendly message and log one ERROR line
     "AI_BUDGET_EXCEEDED".
4. Replace every use of utils/claude.js and chatController.getNvidia with
   services/ai, then delete utils/claude.js. Keep SSE streaming working.
5. GET /api/v1/me/usage → today's counts, limits and reset time (IST
   midnight).
6. Errors: 429 {error:{code:"CAP_REACHED", message, resetsAt}}; 503
   {error:{code:"AI_UNAVAILABLE"}} after the retry fails.
7. Logging: one line per call with task, model, tokensIn, tokensOut,
   costPaise, latencyMs and a hashed user id. Never the prompt or output text.
8. .env.example: AI_PROVIDER=anthropic, ANTHROPIC_API_KEY=dummy,
   AI_MODEL_FAST, AI_MODEL_DRAFT, the four price variables, USD_INR=88,
   AI_DAILY_BUDGET_INR=300.
9. Unit tests in backend/src/__tests__/: cost maths, cap logic, reservation
   release on failure, production refusing the NVIDIA provider.
```

## VERIFY PROMPT (paste into Codex, on branch `cc/p05-ai-layer`)

Use the per-PR security prompt in `04-SECURITY-VERIFICATION.md` §4, then add:

```
Also check, and write any missing test on branch cx/p05-ai-tests:
1. Fire 20 parallel research requests as a FREE user with 9 answers already
   used today: exactly 1 succeeds, 19 get CAP_REACHED.
2. Provider failure (mock a 500 twice) → 503 AI_UNAVAILABLE and the counter
   is back where it started.
3. With NODE_ENV=production and AI_PROVIDER=nvidia, the server refuses to
   start.
4. Cost: 6,000 input + 700 output tokens on the fast model at the .env.example
   prices and USD_INR=88 gives the right paise (calculate by hand in the test).
5. Logs from a full chat request contain no question text, no answer text and
   no email.
6. The budget ceiling: set AI_DAILY_BUDGET_INR=0 → every AI call is refused
   with a friendly message.
Output: findings table, then APPROVE or BLOCK.
```

## Done when
- [ ] Staging answers questions through Claude, and Render logs show cost lines in paise.
- [ ] A free test account hits its cap with a clear message and a reset time.
- [ ] `GET /me/usage` shows the right numbers.
- [ ] NVIDIA isn't called in production; nothing in the code path can call it.
- [ ] The spend limit is set in the Anthropic console.

## Rollback
Set `AI_PROVIDER` to a known-good state and redeploy the previous commit. Never fall back to the NVIDIA trial in production.
