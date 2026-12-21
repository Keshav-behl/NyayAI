# Costs

Prices checked on 18 Dec 2026. Dollar prices are converted at **₹88 per $1** (a planning assumption; check the real rate when you pay). Anything marked "check" changes often: confirm it on the provider's pricing page before relying on it.

## Monthly, from launch

| Item | Plan | $ / month | ₹ / month | Notes |
|---|---|---|---|---|
| API server | Render Starter web service | 7 | ~620 | Always on: no 50-second wake-ups |
| Database | Render Postgres Basic-256mb | 6 + storage | ~530 + storage | Paid plans include point-in-time recovery (3 days on a Hobby workspace) |
| Daily digest + backups | 2 Render cron jobs | ~2 | ~180 | Billed per minute, $1 minimum each |
| Staging | Render free web service + free Postgres | 0 | 0 | The free database expires every 30 days: fine for staging only |
| Frontend | Render Static Site | 0 | 0 | Default choice. **Vercel Hobby can't be used once you charge** (non-commercial only) |
| Frontend (alternative) | Vercel Pro | 20 | ~1,760 | Only if you want to stay on Vercel |
| AI | Anthropic API (Haiku 5.5 + Sonnet 5.5) | usage | see below | Set a monthly spend limit in the Anthropic console |
| Statute vectors | Pinecone Starter | 0 | 0 | Check its limits; paid plans have a monthly minimum |
| File storage | Cloudflare R2 | ~0 | ~0 | Free tier covers the beta (check limits); no egress fees |
| Email | Resend | 0 | 0 | Free tier is enough for beta volumes (check) |
| Errors / analytics / uptime | Sentry, PostHog, UptimeRobot | 0 | 0 | Free tiers |
| Domain | `.in` or `.com` | — | ~50–100 | ₹600–1,200 a year |
| Code | GitHub private repo, Claude Code, Codex | — | already paid | You already pay for both agents |

**Fixed total: about ₹1,400 a month** (about ₹3,150 with Vercel Pro), before AI and payment fees.

## AI cost per lawyer

Anthropic's prices on 18 Dec 2026:
- **Claude Haiku 5.5:** $0.10 per million input tokens and $0.50 per million output tokens (prompts under 100k tokens).
- **Claude Sonnet 5.5:** $2 and $10.

| Action | Model | Assumed tokens (in / out) | Cost per action |
|---|---|---|---|
| Research answer | Haiku 5.5 | 6,000 / 700 | ~₹0.08 |
| Document analysis, 30 pages | Haiku 5.5 | 20,000 / 2,800 | ~₹0.30 |
| Draft | Sonnet 5.5 | 10,000 / 2,500 | ~₹4 |

| Lawyer type | Monthly use | AI cost / month |
|---|---|---|
| Typical | 120 answers, 12 drafts, 8 documents | ~₹60 |
| Heavy | 400 answers, 40 drafts, 30 documents | ~₹200 |
| 50 paying lawyers (mixed) | — | ~₹3,000–5,000 |

Prompt caching on the system prompt lowers these further.

**Correction to an earlier answer in chat:** I said a heavy user would cost ₹220–660 a month at ₹1–3 per request. That used older model prices. At today's Haiku 5.5 price, routine answers cost under 10 paise. AI cost isn't a reason to avoid a low price; the case for ₹799 rests on positioning and on what other legal AI tools charge.

**Guard rails (built in P05):**
- per-plan daily caps
- a global ceiling `AI_DAILY_BUDGET_INR` (start at ₹300 a day)
- alerts at 50%, 80% and 100% of the ceiling

## Payment fees

| Route | Fee | On ₹499 | On ₹4,999 |
|---|---|---|---|
| Manual UPI to your business account | ₹0 (your time to verify) | ₹0 | ₹0 |
| Razorpay standard | 2% + 18% GST on the fee | ~₹11.8 | ~₹118 |
| + Razorpay Subscriptions add-on | ~0.9–1% + GST (check your contract) | ~₹5.8 | ~₹58 |

Razorpay advertises a 0% platform-fee offer for new merchants for 90 days (up to ₹5 lakh volume). Check whether your account gets it.

## One-time costs

| Item | Cost | Notes |
|---|---|---|
| Domain (first year) | ₹600–1,200 | Check trademark availability first |
| Trademark application | ~₹4,500 per class (startups/individuals filing online; check current fee) | Classes 9 and 42 for software and SaaS = ~₹9,000. "NyayAI" has look-alikes: search first, and rename if needed before spending on the brand |
| GST registration | ₹0 | Optional below the turnover threshold; decide with a CA before the first invoice |
| Legal review of policies | ₹0 | Your co-founder |
| **Total** | **~₹10,000–11,000** | |

## What it takes to break even

- **Fixed costs** (₹1,400 a month): 3 founding members at ₹499.
- **Fixed costs + AI for 50 lawyers + fees:** about ₹5,000–7,000 a month, against ₹24,950 from 50 founding members, a gross margin of roughly 75%.
- **Worth applying for:** the Anthropic and AWS startup credits listed in the long-term architecture doc's grants table. They cover the AI bill now and the AWS move later.
