# P13 · Plans and payments: manual UPI first, Razorpay when approved

| | |
|---|---|
| **Days** | Sat 26 Dec (Day 9) part A, manual UPI · Sat 2 Jan (Day 16) part B, Razorpay · Sat 9 Jan (Day 23) receipts |
| **Build** | Claude Code `cc/p13-billing` (backend) · Codex `cx/p13-billing-ui` (billing UI and webhook tests) |
| **Verify** | each verifies the other with the money checks below |
| **Your time** | ~5 h, plus the Razorpay application |

## Plans (seeded in the `Plan` table)

| id | Name | Price | Interval | Limits |
|---|---|---|---|---|
| `FREE` | Free | ₹0 | — | 10 answers/day, 1 draft/day, 3 document analyses/month |
| `FOUNDING_M` | Founding member (monthly) | ₹499 | month | 150 answers/day, 20 drafts/day, 60 analyses/month |
| `FOUNDING_Y` | Founding member (yearly) | ₹4,999 | year | same as above |
| `ADVOCATE_M` | Advocate (monthly) | ₹799 | month | same as above |
| `ADVOCATE_Y` | Advocate (yearly) | ₹7,999 | year | same as above |

- Founding plans are only offered to the first 50 paying users (a counter in code) and until 31 Jan 2027.
- New signups get a 7-day `TRIAL` with paid limits.

## Before you start (you)
- [ ] **Day 9:** apply for a Razorpay account in the company's name: PAN, company documents, current account, website with Terms, Privacy and **Refund** pages (P15).
- [ ] Decide the UPI ID for manual payments: a business account in the company's name, not a personal one.

---

## BUILD PROMPT · part A: plans, entitlements, manual UPI (paste into Claude Code)

```
Task: plans, subscriptions, entitlements and manual UPI payments.
Branch: cc/p13-billing. Follow backend/openapi.yaml. Plan first.

1. Schema: Plan, Subscription, SubStatus, Payment, WebhookEvent from
   docs/build-kit/02-ARCHITECTURE.md section 4. Seed the five plans in the
   table above (prices in paise) with upserts, so the FREE plan from P05 is
   updated, not duplicated. New users get a TRIAL subscription for 7
   days with FOUNDING_M limits.
2. services/billing/plans.js: getActivePlan(userId) → plan and limits
   (EXPIRED or no subscription → FREE). caps.js from P05 now reads limits
   from here.
3. Manual UPI (services/billing/manualUpi.js):
   POST /billing/manual-upi {planId, utr}: validate the UTR (12 digits),
   unique; create Payment PENDING with the amount FROM THE PLAN TABLE (never
   from the client). The response shows the business UPI ID and the exact
   amount to pay.
   Admin: GET /admin/payments/pending; POST /admin/payments/{id}/approve
   activates or extends the subscription (month or year from the later of now
   and the current period end) in ONE transaction with the payment update;
   POST /admin/payments/{id}/reject. Both SUPER_ADMIN only and audit-logged.
4. Founding limit: refuse FOUNDING_* plans once 50 founding payments are
   CAPTURED or after FOUNDING_DEADLINE (env, default 2027-01-31T23:59:59+05:30).
5. GET /billing/plans (only purchasable plans), GET /billing/subscription,
   GET /billing/payments (own only), POST /billing/cancel (cancel at period
   end).
6. Unit tests: entitlement resolution, period extension maths (month and year
   from the right start), founding limit, approval in one transaction.
```

## BUILD PROMPT · part B: Razorpay (paste into Claude Code, Day 16, only once Razorpay is approved; otherwise skip)

```
Task: Razorpay Subscriptions with UPI AutoPay and cards, behind
FEATURE_GATEWAY_PAYMENTS. Same branch name with -b suffix.

1. Plans are created in the Razorpay dashboard by the human; store their ids
   in Plan.razorpayPlanId (admin script, not hard-coded).
2. POST /billing/checkout {planId}: create a Razorpay subscription for the
   user (customer_notify on), store razorpaySubscriptionId with status
   PENDING, return {subscriptionId, keyId} for Razorpay Checkout.
3. POST /billing/webhook:
   - Mounted BEFORE express.json, with express.raw({type:
     'application/json'}).
   - Verify X-Razorpay-Signature = HMAC-SHA256(rawBody,
     RAZORPAY_WEBHOOK_SECRET) using crypto.timingSafeEqual; invalid → 400 and
     log once.
   - Idempotency: insert WebhookEvent(id = event id) first; on unique
     conflict, return 200 and do nothing.
   - Handle subscription.authenticated, activated, charged (create Payment
     CAPTURED, extend period), pending, halted (PAST_DUE), cancelled,
     completed; payment.failed.
   - Out-of-order safety: never move a subscription backwards in time;
     derive the period end from the event payload's current_end.
   - Respond 200 quickly; do the heavier work in the same transaction (keep
     it small).
4. The browser's "payment success" callback only shows "processing";
   entitlements change ONLY from webhooks.
5. Cancel: call Razorpay's cancel at cycle end, then mark cancelAtPeriodEnd.
6. Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET in
   env only; test-mode keys on staging.
```

## BUILD PROMPT · billing UI and webhook tests (paste into Codex)

```
Task: billing screens and money tests. Branch: cx/p13-billing-ui.
1. Billing page (More → Billing):
   - current plan, status and renewal date
   - usage today against limits (GET /me/usage)
   - plan cards from GET /billing/plans (never hard-coded prices)
   - "Pay by UPI": shows the UPI ID and amount from the API and a field for
     the 12-digit UTR, then "We'll activate within a few hours"
   - when the gateway flag is on, "Pay with Razorpay" opens Razorpay Checkout
     with the subscriptionId; after the callback show "Processing payment…"
     and poll GET /billing/subscription; never mark paid on the client
   - cancel at period end; receipts list
2. Admin page: pending manual payments with approve/reject (SUPER_ADMIN
   only; hidden otherwise).
3. backend/tests/billing.*.test.js:
   - a client can't set the amount or the plan status
   - a duplicate UTR is rejected
   - a non-admin can't approve
   - approval extends the period correctly
   - webhook with a bad signature → 400
   - the same event twice → one effect
   - out-of-order events (charged before activated) → correct final state
   - a halted subscription loses paid limits at period end
   Use real HMAC signatures computed in the test with a test secret.
```

## VERIFY PROMPTS
- **Codex verifies Claude Code's billing branches:** use the per-PR security prompt (`04` §4) and section 4 of the audit prompt (money).
- **Claude Code verifies Codex's UI:**
  ```
  Verify the billing UI. You did not write it. Prices and UPI ID come only
  from the API; nothing in the client can mark a payment or plan as active;
  Razorpay Checkout is loaded only from Razorpay's official script URL and
  allowed by the CSP; the admin page is hidden and its API calls fail for
  non-admins. Output findings, APPROVE or BLOCK.
  ```

## Receipts (Day 23, Claude Code)
- After every captured payment, email a receipt: plan, amount, date, payment reference, company name and address.
- Add GST lines only if the company is GST-registered (a CA decides the registration and the service code). Store receipts as PDFs in R2.

## Done when
- [ ] A manual UPI payment is approved by the admin and the account gets paid limits immediately.
- [ ] On staging (test mode), a Razorpay subscription activates only through the webhook.
- [ ] Duplicate and forged webhooks do nothing.
- [ ] One real ₹499 payment has gone through end to end, and a refund has been tested.
