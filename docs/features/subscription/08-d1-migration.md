> [AIVO Pricing, Subscription & Feature Limits](README.md) · Part 8 of 8 · [← Previous](07-recommended-default-selection.md)

# 75. D1 Migration

Suggested:

```text
0009_billing
```

Tables:

```text
subscription_plans

subscriptions

subscription_events

feature_usage

ai_usage

billing_customers

billing_transactions
```

Optional later:

```text
subscription_prices

promotion_codes

billing_experiments
```

---

# 76. Critical Invariants

The API MUST enforce:

```text
One active subscription per user

One introductory trial per eligible user

Entitlements always resolved server-side

Usage updates are atomic

Webhook processing is idempotent

Duplicate payment events are safe

AI quota cannot be bypassed by a client

Downgrade never deletes user history

Expired subscriptions fall back safely

Safety functionality is never blocked by plan limits
```

---

# 77. Relationship With AI Routing

`pricing.md` defines:

```text
WHAT

the user is entitled to.
```

`ai-routing.md` defines:

```text
HOW

AIVO fulfills the request cheaply.
```

Flow:

```text
Subscription Plan
      ↓
Entitlement
      ↓
Feature Request
      ↓
Usage Limit
      ↓
AI Routing
      ↓
Cheapest Capable Model
      ↓
Cost Tracking
```

These systems MUST remain separate.

---

# 78. Relationship With Existing Architecture

AIVO's two existing principles remain unchanged:

> **Every number is computed by deterministic code. AI explains numbers, it never produces them.**

and:

> **Business rules live in exactly one place: the API.**

Subscription adds a third principle:

> **Paid access is controlled by server-side entitlements, never by UI visibility.**

A fourth principle should govern AI economics:

> **If deterministic code can perform the task, do not spend an AI inference on it.**

---

# 79. Final Recommended Model

```text
                         AIVO
                           │
                           ▼
                       7 DAY PRO
                         TRIAL
                           │
                 ┌─────────┴─────────┐
                 │                   │
                 ▼                   ▼
                FREE                PAID
                                      │
                              ┌───────┴───────┐
                              │               │
                              ▼               ▼
                            PLUS              PRO
                           79K/mo            149K/mo
                              │               │
                              └───────┬───────┘
                                      │
                                      ▼
                                 Entitlements
                                      │
                                      ▼
                                  AI Router
                                      │
                    ┌─────────────────┼─────────────────┐
                    │                 │                 │
                    ▼                 ▼                 ▼
                 NO AI          CHEAP MODEL       STRONG MODEL
                    │                 │                 │
                    └─────────────────┼─────────────────┘
                                      │
                                      ▼
                                 Cost Tracking
                                      │
                                      ▼
                                Margin Control
```

Final pricing recommendation:

```text
FREE

0đ


PLUS

79,000đ/month
790,000đ/year


PRO

149,000đ/month
1,490,000đ/year


NEW USERS

7-day Pro trial
No card required
```

At:

```text
70 Plus
+
30 Pro
```

AIVO generates:

```text
~10,000,000 VND MRR
```

from 100 paying subscribers.

Given Cloudflare Workers' low $5 base platform cost, generous included request capacity, and usage-based Workers AI pricing, AIVO's architecture is well suited to keeping platform variable cost small at this scale, provided `ai-routing.md` is actually implemented and expensive AI calls remain bounded. 【2-7d14b9】【1-b4ed4d】

The central business rule should therefore be:

> **Free builds the habit. Plus sells planning and intelligence. Pro sells continuous AI adaptation.**

---

# Referral Program (2026-11-20)

Approved by the owner on 2026-11-20: the invited friend gets 3 days, the inviter gets 1 day.

## Rules

```text
Invited friend      +3 days of AIVO Pro, added to their trial
Inviter             +1 day of access for each friend who redeems
Inviter limit       30 rewarded friends
Redeem window       the first 14 days after the trial started
One code per user   a user redeems at most one code, ever
```

## Eligibility

- A friend can redeem a code only when AIVO granted them a trial. The trial is bound to the account, the OAuth identities and the emails, so a second account of the same person has no trial and can never redeem its own code.
- A user never redeems their own code.
- Two users never reward each other in both directions.
- After 30 rewarded friends, a new friend still gets their 3 days and the inviter gets nothing.

## Days of access

- A user in a trial gets the days added to the end of the trial.
- A user whose trial ended, or who never had one, gets AIVO Pro from now for the days. The start of the trial is kept, so the trial is never granted again.
- A paying user keeps their plan and their paid period gets longer.

## Flow

```text
Invite link  https://web.aivo.website/?ref=CODE
      ↓
Home page keeps the code in the browser
      ↓
Sign in → onboarding → trial starts
      ↓
The web app redeems the kept code once
```

The code can also be typed on the subscription screen of both clients.

## Endpoints

```text
GET  /billing/referral
POST /billing/referral/redeem
```

---

[AIVO Pricing, Subscription & Feature Limits](README.md) · Part 8 of 8 · [← Previous](07-recommended-default-selection.md)
