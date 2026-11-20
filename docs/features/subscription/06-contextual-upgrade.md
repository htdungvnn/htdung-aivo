> [AIVO Pricing, Subscription & Feature Limits](README.md) · Part 6 of 8 · [← Previous](05-entitlement-architecture.md) · [Next →](07-recommended-default-selection.md)

# 56. Contextual Upgrade

Use contextual upgrade prompts instead of constant advertising.

Examples:

After Free scan limit:

```text
Unlock more food scans
```

After viewing Analysis:

```text
Understand this trend with AI
```

After Weekly Report:

```text
Unlock personalized weekly insights
```

After Schedule:

```text
Let AIVO automatically adapt your schedule
```

---

# 57. Trial Conversion UX

During trial, mark paid value:

```text
PRO
```

Example:

```text
AI Coach                         PRO

Advanced Weekly Analysis         PRO

Adaptive Schedule                PRO
```

But avoid intrusive banners on every screen.

The user should naturally discover why Pro has value.

---

# 58. Trial Analytics

Track:

```text
trial_started

trial_day_1_active

trial_day_3_active

trial_day_5_active

trial_expiring

trial_converted

trial_expired

trial_to_plus

trial_to_pro
```

Also:

```text
trial_ai_coach_used

trial_nutrition_scan_used

trial_schedule_generated

trial_weekly_report_viewed
```

This allows identification of the features that actually drive conversion.

---

# 59. Subscription Analytics

Track:

```text
MRR

ARR

ARPU

ARPPU

Free → Trial

Trial → Paid

Trial → Plus

Trial → Pro

Plus → Pro

Pro → Plus

Paid → Churn

Monthly Churn

Annual Churn
```

Critical:

```text
AI Cost Per Paid User
```

and:

```text
Contribution Margin Per Paid User
```

---

# 60. Margin Monitoring

Admin:

```text
Subscription Economics

Paying Users
100

MRR
10.0M VND

AI Cost
1.1M VND

Infrastructure
400K VND

Payment Cost
400K VND

Contribution
8.1M VND

Contribution Margin
81%
```

The values above are illustrative.

Actual dashboard values MUST come from production billing and usage data.

---

# 61. Feature Cost Dashboard

```text
AI COST BY FEATURE

AI Coach
      41%

Nutrition Vision
      29%

Schedule
      11%

Weekly Report
      8%

Health AI
      7%

Other
      4%
```

This helps answer:

```text
Which feature is expensive?

Which plan is profitable?

Which quota should change?

Which model should be replaced?
```

---

# 62. Kill Switches

Critical for AI cost control.

Environment / remote configuration:

```text
AI_COACH_ENABLED

AI_NUTRITION_SCAN_ENABLED

AI_SCHEDULE_ENABLED

AI_HEALTH_ENABLED

AI_WEEKLY_REPORT_ENABLED
```

Also:

```text
MAX_DAILY_AI_COST

MAX_MONTHLY_AI_COST
```

If abnormal spending occurs:

```text
Alert

↓

Route cheaper

↓

Rate limit

↓

Disable non-critical AI
```

Health safety pathways should NOT be disabled.

---

# 63. Fair Use

Pro should feel generous but must still have protection against automation or abuse.

Fair use examples:

```text
Automated scripted requests

Account sharing

Bot traffic

Bulk image processing

Using AIVO AI as an external API

Intentional quota circumvention
```

Normal users should almost never encounter fair-use restrictions.

---

# 64. Grandfathering

If pricing changes:

```text
Existing subscribers
```

may retain:

```text
Old Plan Price
```

for a defined period.

Store:

```text
priceVersion
```

Example:

```text
AIVO_PLUS_V1

79,000 VND
```

Future:

```text
AIVO_PLUS_V2

99,000 VND
```

Never infer historical pricing from current config.

---

# 65. Pricing Config

Do NOT hardcode prices throughout clients.

Use:

```text
SubscriptionPlan
```

Example:

```ts
type PlanConfig = {
  id: "FREE" | "PLUS" | "PRO";

  priceVersion: string;

  monthlyPriceVnd: number;

  annualPriceVnd: number;

  entitlements: Entitlement[];
};
```

Clients retrieve:

```text
GET /billing/plans
```

---

# 66. Recommended Launch Pricing

Final recommendation:

```text
AIVO FREE

0đ

For building healthy habits


AIVO PLUS

79,000đ / month

790,000đ / year

For people who want AIVO to
understand and plan for them


AIVO PRO

149,000đ / month

1,490,000đ / year

For people who want AIVO to
continuously adapt and optimize
their wellness plan
```

All new eligible users:

```text
7 DAYS AIVO PRO FREE

No card required
```

---

[AIVO Pricing, Subscription & Feature Limits](README.md) · Part 6 of 8 · [← Previous](05-entitlement-architecture.md) · [Next →](07-recommended-default-selection.md)
