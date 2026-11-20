> [AIVO Pricing, Subscription & Feature Limits](README.md) · Part 7 of 8 · [← Previous](06-contextual-upgrade.md) · [Next →](08-d1-migration.md)

# 67. Recommended Default Selection

Pricing page:

```text
FREE

0đ

[Continue Free]


PLUS                 MOST POPULAR

79K / month

[Start 7-Day Trial]


PRO

149K / month

[Start 7-Day Trial]
```

However, because the trial itself unlocks Pro:

```text
Start Free Trial
      ↓
7-Day Pro
      ↓
Choose Plus / Pro
```

is an even simpler onboarding journey.

---

# 68. 100-User Objective

If "100 users" means:

```text
100 REGISTERED users
```

AIVO should NOT expect profitability.

Many will remain Free.

The economically useful milestone is:

```text
100 PAYING users
```

Recommended target mix:

```text
70 Plus

30 Pro
```

giving:

```text
MRR ≈ 10M VND
```

before fees and operating costs.

A more realistic acquisition funnel could look like:

```text
1,000 Registered Users

↓

500 Meaningfully Activated

↓

250 Use Trial Actively

↓

100 Paying

↓

~10M VND MRR
```

This is a planning scenario, not a predicted conversion rate.

Actual conversion rates should replace assumptions as soon as AIVO has production cohorts.

---

# 69. Break-Even Formula

Do not hardcode:

```text
100 users = break even
```

Calculate dynamically:

```text
Contribution Per Paying User

=

ARPPU

-

AI Variable Cost

-

Infrastructure Variable Cost

-

Payment Fee

-

Store Fee

-

Variable Support Cost
```

Then:

```text
Break-Even Paying Users

=

Fixed Monthly Costs
────────────────────────────
Average Contribution/User
```

Example:

```text
Fixed operating costs

5,000,000đ


Average contribution

75,000đ/user
```

Break-even:

```text
5,000,000
─────────
75,000

≈ 67 paying users
```

If fixed costs are:

```text
15,000,000đ
```

the same product would need:

```text
~200 paying users
```

Therefore profitability depends far more on:

```text
Team Cost

Marketing Cost

Store Commission

Support

Tax
```

than raw Cloudflare infrastructure at AIVO's first 100 users.

---

# 70. Recommended KPI Targets

Initial product targets:

```text
Trial Activation

> 60% use at least one Pro AI feature


Trial → Paid

Target for experimentation:
10-25%


Paid Plan Mix

Plus
60-80%

Pro
20-40%


AI Cost / Revenue

Target
< 15%


Infrastructure + AI / Revenue

Target
< 20%


Contribution Margin

Target
> 70%
```

These are AIVO internal targets, not industry guarantees.

---

# 71. Optimize Conversion Before Raising Price

Before increasing price, test:

```text
Trial onboarding

Paywall timing

Plus vs Pro positioning

Annual discount

AI quotas

Feature discovery

Weekly report engagement

AI Coach engagement
```

A user who never discovers:

```text
Adaptive Schedule

Meal Planning

AI Coach

Weekly Insights
```

will not understand why AIVO costs:

```text
149K/month
```

even if the feature is excellent.

---

# 72. What NOT To Do

Do NOT launch:

```text
Unlimited expensive AI
```

Do NOT:

```text
Use strongest AI model for every request
```

Do NOT:

```text
Start trial before onboarding completion
```

Do NOT:

```text
Delete historical data after downgrade
```

Do NOT:

```text
Paywall safety
```

Do NOT:

```text
Calculate analytics with LLM
```

Do NOT:

```text
Trust client-side entitlement checks
```

Do NOT:

```text
Assume web payment processor fees
represent iOS / Android economics
```

---

# 73. Cost Optimization Loop

```text
AI Usage
      ↓
Record Real Cost
      ↓
Aggregate Per Feature
      ↓
Aggregate Per Plan
      ↓
Calculate Cost/User
      ↓
Compare Against Revenue
      ↓
Too Expensive?
   ┌───────┴────────┐
   │                │
  NO               YES
   │                │
   ▼                ▼
Continue      Optimize Router
                   ↓
              Reduce Context
                   ↓
                 Cache
                   ↓
          Move Logic To Code
                   ↓
             Adjust Quota
```

Quota should be the last optimization lever after removing waste.

---

# 74. Recommended Implementation Order

```text
1. Subscription tables

2. Plan configuration

3. Entitlement service

4. 7-day Pro trial

5. Usage tracking

6. AI cost tracking

7. Feature guards

8. Upgrade UI

9. Web billing

10. Mobile billing

11. Billing webhooks

12. Subscription analytics

13. Cost dashboard

14. Annual plans
```

Do not build complex billing analytics before core entitlements work reliably.

---

[AIVO Pricing, Subscription & Feature Limits](README.md) · Part 7 of 8 · [← Previous](06-contextual-upgrade.md) · [Next →](08-d1-migration.md)
