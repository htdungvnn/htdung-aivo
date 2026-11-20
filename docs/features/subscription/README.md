# AIVO Pricing, Subscription & Feature Limits

> Status: Implemented (Phase 1)
> The implementation is built from
> [`docs/plans/2026-11-15-subscription.md`](../../plans/2026-11-15-subscription.md)
> and documented in
> [`docs/features/subscription/implementation.md`](implementation.md).
> The plans, the entitlements, the trial, the usage metering, the `/billing/*`
> endpoints, the subscription screens, the prepaid SePay payment (one month or
> twelve months, web only) and the referral program are on the request path.
> The AI cost metering and the analytics of the trial are the remaining items
> of the specification.

## 1. Overview

AIVO should use a freemium subscription model designed around three goals:

1. Make onboarding extremely easy with a **7-day full Premium trial**
2. Keep infrastructure and AI cost predictable
3. Reach positive unit economics even at approximately **100 paying users/month**

Product positioning:

> **AIVO — Better Every Day.**

AIVO is not selling "access to AI."

AIVO is selling:

```text
Understand Me
    ↓
Plan For Me
    ↓
Guide Me
    ↓
Track Me
    ↓
Adapt For Me
```

The subscription model therefore should monetize:

```text
Personalization

AI usage

Automation

Long-term analysis

Advanced planning

Advanced Coach capabilities
```

while keeping core health tracking accessible.

## Contents

This document is split into 8 parts. Every section links to its place.

### [Part 1 — 2. Pricing Strategy](01-pricing-strategy.md)

- [2. Pricing Strategy](01-pricing-strategy.md#2-pricing-strategy)
- [3. Why These Prices](01-pricing-strategy.md#3-why-these-prices)
- [4. 7-Day Premium Trial](01-pricing-strategy.md#4-7-day-premium-trial)
- [5. Trial Lifecycle](01-pricing-strategy.md#5-trial-lifecycle)
- [6. Trial Rules](01-pricing-strategy.md#6-trial-rules)
- [7. Trial Notification Flow](01-pricing-strategy.md#7-trial-notification-flow)
- [8. Free Plan](01-pricing-strategy.md#8-free-plan)
- [9. Free Features](01-pricing-strategy.md#9-free-features)
- [10. Free Nutrition](01-pricing-strategy.md#10-free-nutrition)
- [11. Free AI Coach](01-pricing-strategy.md#11-free-ai-coach)

### [Part 2 — 12. Free Schedule](02-free-schedule.md)

- [12. Free Schedule](02-free-schedule.md#12-free-schedule)
- [13. Free Analysis](02-free-schedule.md#13-free-analysis)
- [14. Free Weekly Report](02-free-schedule.md#14-free-weekly-report)
- [15. AIVO Plus](02-free-schedule.md#15-aivo-plus)
- [16. Plus Features](02-free-schedule.md#16-plus-features)
- [17. Plus Nutrition](02-free-schedule.md#17-plus-nutrition)
- [18. Plus AI Coach](02-free-schedule.md#18-plus-ai-coach)
- [19. Plus Schedule](02-free-schedule.md#19-plus-schedule)
- [20. Plus Analysis](02-free-schedule.md#20-plus-analysis)
- [21. Plus Weekly Report](02-free-schedule.md#21-plus-weekly-report)
- [22. AIVO Pro](02-free-schedule.md#22-aivo-pro)
- [23. Pro Features](02-free-schedule.md#23-pro-features)
- [24. Pro AI Coach](02-free-schedule.md#24-pro-ai-coach)
- [25. Pro Nutrition](02-free-schedule.md#25-pro-nutrition)

### [Part 3 — 26. Pro Schedule](03-pro-schedule.md)

- [26. Pro Schedule](03-pro-schedule.md#26-pro-schedule)
- [27. Pro Analysis](03-pro-schedule.md#27-pro-analysis)
- [28. Pro Health AI](03-pro-schedule.md#28-pro-health-ai)
- [29. Feature Matrix](03-pro-schedule.md#29-feature-matrix)
- [30. Recommended Paywall Strategy](03-pro-schedule.md#30-recommended-paywall-strategy)
- [31. Why Offline Coach Should Be Free](03-pro-schedule.md#31-why-offline-coach-should-be-free)
- [32. Cloudflare Cost Model](03-pro-schedule.md#32-cloudflare-cost-model)
- [33. Workers AI Cost](03-pro-schedule.md#33-workers-ai-cost)
- [34. Important AI Cost Principle](03-pro-schedule.md#34-important-ai-cost-principle)
- [35. Cloudflare D1 / R2 / Queues Budget](03-pro-schedule.md#35-cloudflare-d1--r2--queues-budget)

### [Part 4 — 36. Nutrition Image Storage](04-nutrition-image-storage.md)

- [36. Nutrition Image Storage](04-nutrition-image-storage.md#36-nutrition-image-storage)
- [37. Unit Economics Target](04-nutrition-image-storage.md#37-unit-economics-target)
- [38. 100 Paying User Scenario](04-nutrition-image-storage.md#38-100-paying-user-scenario)
- [39. Revenue at 100 Paying Users](04-nutrition-image-storage.md#39-revenue-at-100-paying-users)
- [40. Conservative Small-Scale Platform Budget](04-nutrition-image-storage.md#40-conservative-small-scale-platform-budget)
- [41. Example Profitability Model](04-nutrition-image-storage.md#41-example-profitability-model)
- [42. Payment Processing](04-nutrition-image-storage.md#42-payment-processing)
- [43. Mobile Subscription Warning](04-nutrition-image-storage.md#43-mobile-subscription-warning)
- [44. Subscription Domain Model](04-nutrition-image-storage.md#44-subscription-domain-model)

### [Part 5 — 45. Entitlement Architecture](05-entitlement-architecture.md)

- [45. Entitlement Architecture](05-entitlement-architecture.md#45-entitlement-architecture)
- [46. Entitlement Examples](05-entitlement-architecture.md#46-entitlement-examples)
- [47. AI Usage Domain](05-entitlement-architecture.md#47-ai-usage-domain)
- [48. Hard Cost Guard](05-entitlement-architecture.md#48-hard-cost-guard)
- [49. Soft Limit vs Hard Limit](05-entitlement-architecture.md#49-soft-limit-vs-hard-limit)
- [50. Cost Guard Responses](05-entitlement-architecture.md#50-cost-guard-responses)
- [51. Billing API](05-entitlement-architecture.md#51-billing-api)
- [52. Billing Authority](05-entitlement-architecture.md#52-billing-authority)
- [53. Feature Access Flow](05-entitlement-architecture.md#53-feature-access-flow)
- [54. Usage Reservations](05-entitlement-architecture.md#54-usage-reservations)
- [55. Upgrade UX](05-entitlement-architecture.md#55-upgrade-ux)

### [Part 6 — 56. Contextual Upgrade](06-contextual-upgrade.md)

- [56. Contextual Upgrade](06-contextual-upgrade.md#56-contextual-upgrade)
- [57. Trial Conversion UX](06-contextual-upgrade.md#57-trial-conversion-ux)
- [58. Trial Analytics](06-contextual-upgrade.md#58-trial-analytics)
- [59. Subscription Analytics](06-contextual-upgrade.md#59-subscription-analytics)
- [60. Margin Monitoring](06-contextual-upgrade.md#60-margin-monitoring)
- [61. Feature Cost Dashboard](06-contextual-upgrade.md#61-feature-cost-dashboard)
- [62. Kill Switches](06-contextual-upgrade.md#62-kill-switches)
- [63. Fair Use](06-contextual-upgrade.md#63-fair-use)
- [64. Grandfathering](06-contextual-upgrade.md#64-grandfathering)
- [65. Pricing Config](06-contextual-upgrade.md#65-pricing-config)
- [66. Recommended Launch Pricing](06-contextual-upgrade.md#66-recommended-launch-pricing)

### [Part 7 — 67. Recommended Default Selection](07-recommended-default-selection.md)

- [67. Recommended Default Selection](07-recommended-default-selection.md#67-recommended-default-selection)
- [68. 100-User Objective](07-recommended-default-selection.md#68-100-user-objective)
- [69. Break-Even Formula](07-recommended-default-selection.md#69-break-even-formula)
- [70. Recommended KPI Targets](07-recommended-default-selection.md#70-recommended-kpi-targets)
- [71. Optimize Conversion Before Raising Price](07-recommended-default-selection.md#71-optimize-conversion-before-raising-price)
- [72. What NOT To Do](07-recommended-default-selection.md#72-what-not-to-do)
- [73. Cost Optimization Loop](07-recommended-default-selection.md#73-cost-optimization-loop)
- [74. Recommended Implementation Order](07-recommended-default-selection.md#74-recommended-implementation-order)

### [Part 8 — 75. D1 Migration](08-d1-migration.md)

- [75. D1 Migration](08-d1-migration.md#75-d1-migration)
- [76. Critical Invariants](08-d1-migration.md#76-critical-invariants)
- [77. Relationship With AI Routing](08-d1-migration.md#77-relationship-with-ai-routing)
- [78. Relationship With Existing Architecture](08-d1-migration.md#78-relationship-with-existing-architecture)
- [79. Final Recommended Model](08-d1-migration.md#79-final-recommended-model)
- [Referral Program (2026-11-20)](08-d1-migration.md#referral-program-2026-11-20)
