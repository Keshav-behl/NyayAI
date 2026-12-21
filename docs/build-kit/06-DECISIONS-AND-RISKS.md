# Decisions and risks

## Decisions (18 Dec 2026)

Change a decision only by writing a new line here with the date and the reason.

| # | Decision | Why | Revisit when |
|---|---|---|---|
| D1 | **Stay on Render** for the API and database; move to AWS Mumbai later in one planned migration | The outage came from a free database and no monitoring, not from Render. AWS would cost days of setup and several times the money now | Any AWS trigger in `02-ARCHITECTURE.md` §12 |
| D2 | **Frontend off Vercel Hobby before taking money.** Default: Render Static Site (free); alternative: Vercel Pro ($20/month) | Vercel's Hobby plan is for non-commercial use only | — |
| D3 | **AI provider: Anthropic API.** Claude Haiku 5.5 for answers and document analysis, Claude Sonnet 5.5 for drafting. NVIDIA's build.nvidia.com only for local experiments with public text | NVIDIA's API trial terms are for testing and evaluation, not production, and allow NVIDIA to use prompts and outputs. Client documents can't go there | Bedrock in India at the AWS move |
| D4 | **Keep Pinecone** for statute sections (no personal data in it) | Works today; changing it this month adds risk | AWS move (pgvector or OpenSearch) |
| D5 | **First product = Today board + drafting + research.** Marketplace, organisations, API keys and citizen chat are switched off by flags | Narrow beats wide; Bar Council Rule 36 risk on promoting lawyers; two founders, part time | 300 paying lawyers |
| D6 | **Pricing:** ₹799/month or ₹7,999/year list; founding members (first 50) ₹499/month or ₹4,999/year, kept while they stay; a free tier with tight caps | Comparable legal AI tools charge ₹700–2,500 a month; ₹399 sits at ChatGPT Go's price | After 25 paying lawyers |
| D7 | **Court dates: manual entry and Excel import now.** A licensed court-data API later, behind a flag. Never scrape official portals or solve CAPTCHAs | There's no official public eCourts API; scraping with CAPTCHA-solving is a legal and terms-of-service risk | When manual entry is the top complaint |
| D8 | **Be honest about data location:** the privacy policy says data is stored in the US until the AWS move | A false "stored in India" claim would be worse than the fact | AWS move |
| D9 | **Payments: manual UPI first,** Razorpay Subscriptions with UPI AutoPay after the account is approved | Approval takes days; revenue shouldn't wait for it | — |
| D10 | **Hindi:** labels for the 40 most-used UI strings; drafts in English by default, Hindi on request | Big value for little work; full Hindi needs legal review | After beta feedback |
| D11 | **One agent builds, the other verifies, you merge** | Nobody grades their own work | — |
| D12 | **Evidence rule:** no public claim without proof in `docs/evidence/` | The current site's claims were false | — |

## Risks

| Risk | Likelihood | Impact | What we do about it | Owner |
|---|---|---|---|---|
| You don't have the hours (exams, internship, other projects) | High | High | Calendar shifts by the hours lost; the drop order in `00-START-HERE.md`; weekly checkpoints | You |
| Lawyers don't pay | Medium | Critical | Interviews before features; founding offer; kill or change-course points on 31 Jan and 31 Mar | You + co-founder |
| Wrong law in an answer or a draft | Medium | High | Answers only from retrieved sections; citations checked in code; 50-question accuracy test ≥ 80% with no invented sections; co-founder reviews drafts; clear labels | Co-founder + CC |
| One user sees another's data | Low–medium | Critical | Ownership checks everywhere; ownership tests in CI; two audits | CC + CX |
| AI bill spike or free-tier abuse | Medium | Medium | Per-user caps, global rupee ceiling, alerts, spend limit in the Anthropic console | CC |
| Payment account approval delayed | Medium | Medium | Manual UPI with admin activation | You |
| Bar Council issues: co-founder's executive role; how NyayAI is marketed | Medium | High | Ask the State Bar Council; consider a non-executive director role; market a tool to lawyers, never lawyers to the public | Co-founder |
| Name clash ("NyayAI" and look-alikes) | Medium | Medium | Trademark search before buying the domain; rename early if needed | You |
| Agents write insecure or broken code | Medium | High | Cross-verification, CI gates, ownership tests, two audits | You |
| The two agents edit the same files | Medium | Low | Folder ownership, separate worktrees, schema changes by CC only | You |
| Database or hosting failure again | Low | High | Paid plans, backups, restore drills, uptime alerts, runbooks | CC + you |
| Competitors move faster (NyayAssist, Jhana, SCC Online and Manupatra AI) | High | Medium | Own one segment's daily workflow; ship weekly; talk to lawyers weekly | You + co-founder |
| Compliance gaps: DPDP duties from May 2027; CERT-In's 180-day logs in India | Medium | Medium | Policies and consent now; logs in India at the AWS move; gap written down here | CC + co-founder |
