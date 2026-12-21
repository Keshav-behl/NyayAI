# P19 · Beta, conversion and launch (4 to 15 January)

| | |
|---|---|
| **Days** | Mon 4 Jan (Day 18) to Fri 15 Jan (Day 29) |
| **Owners** | **You and your co-founder** (people work) · Claude Code (help pages and message drafts) · Codex (QA) |
| **The number that matters** | By Sun 17 Jan: **10 lawyers paying and using it at least 3 days a week** |

## Rules for talking to lawyers
- Bar Council rules stop advocates advertising or soliciting work. NyayAI is a **tool sold to advocates**, which is fine. Never market lawyers to the public, never rank them, never offer to send them clients.
- Messages to lawyers you don't know go only through your co-founder's introductions or bar contacts, never bulk WhatsApp blasts.
- Use real words from interviews. No claims without evidence.

---

## Beta onboarding (Days 18–19): 10 lawyers from the interviews

**Invite message** (your co-founder sends it from his own number; edit freely):
> Namaste [Name] ji, thank you for the time last week. We've built the first version of what we discussed: your hearings for tomorrow on your phone, the next date recorded in two taps, and first drafts in your own format. Can I set it up with you in 15 minutes tomorrow? It's free for 7 days; after that it's ₹499 a month for the first 50 advocates. – [Co-founder]

**The 15-minute onboarding call**
1. Account and consent.
2. Import their diary (Excel) or add their 5 nearest matters.
3. Record one real next date.
4. One draft in their own format: convert one of their Word files with `{{placeholders}}` together.
5. Subscribe the calendar on their phone.
6. Tell them: "Message me on WhatsApp anytime it annoys you."

**Watch session** (Day 21, 3 lawyers): use the usability test in `03-DESIGN.md` §9.

## Conversion day (Mon 11 Jan)

**Ask on a call, not by text:**
> You've used NyayAI for a week: [what they did, from the dashboard: "you recorded 14 next dates and made 3 drafts"]. The founding price is ₹499 a month, or ₹4,999 a year, which is two months free, and it stays at that price while you're subscribed. Shall I set it up now? UPI is fine.

| Objection | Answer |
|---|---|
| "Too expensive" | "What does it save you? If it's less than ₹499 of your time a month, it isn't worth it, so tell me what would make it worth it." Write down the answer. |
| "Later" | "The founding price ends on 31 January. Can I hold it for you if you pay for one month now?" |
| "My clerk does this" | "Does your clerk have tomorrow's list at 7 pm on your phone, and draft a bail application in your format in a minute?" |
| "Is my data safe?" | Explain plainly: encrypted, private to their account, where it's stored, the delete-my-data button, and the AI provider named in the privacy page. |

Record every yes, no and reason in `docs/interviews/conversion.md`.

## Launch day (Fri 15 Jan)
1. **Morning:** smoke suite green; uptime and Sentry quiet; AI budget fine.
2. Your co-founder messages the next 20 lawyers on the list (introductions, not blasts).
3. Bar-association contacts:
   - Start with associations not caught up in a dispute; Karnal's was flagged as higher-risk earlier.
   - Offer a 20-minute demo at the bar room, a tool demo only.
4. LinkedIn post (from you, honest):
   - what you built
   - who it's for
   - "in beta"
   - the founding offer
   - no numbers you can't prove
5. **Evening:** count signups, onboarding calls booked and payments. Write the 16–31 January plan from these numbers.

**Demo script (5 minutes)**
1. Today board: "This is tomorrow."
2. Next-date sheet: "Two taps, then WhatsApp the client."
3. Draft studio: their kind of application, in their format.
4. Ask: "IPC 498A, what is it now?", showing the mapping chip and citations.
5. The price, and the founding deadline.

## After launch: Sun 17 Jan assignment check
- 10 or more paying and using it at least 3 days a week → keep going. The next focus is retention and the next 25.
- 5–9 → keep going, but spend the next two weeks only on what made the others say no.
- Fewer than 5 → stop building features. Go back to interviews and change the customer or the task (the kill criteria are in the gstack review: 31 Jan and 31 Mar).

## Material Claude Code drafts (Day 27)
```
Task: write help-page text (8 how-tos from P14), the onboarding call
checklist, the invite and conversion messages above in Hindi and English,
and a one-page demo script. Plain words, no claims without evidence, nothing
that markets an advocate to the public. Save in docs/launch/.
```
