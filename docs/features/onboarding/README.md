# AIVO Onboarding Feature

> Status: Implemented
> The endpoints the Worker serves: [`docs/features/api-reference/README.md`](../api-reference/README.md#61-the-endpoints-of-the-api)

## 1. Overview

AIVO onboarding collects the minimum information required to understand the user and create an initial personalized wellness plan.

Onboarding is available after the user's first successful authentication.

Supported clients:

```text
apps/mobile
apps/web
```

Backend:

```text
apps/api
Hono
Cloudflare Workers
```

The primary onboarding flow is designed **mobile-first**.

Web must support the same core information and account state, but the interaction may adapt to larger screens.

## Contents

This document is split into 6 parts. Every section links to its place.

### [Part 1 — 2. Product Goal](01-product-goal.md)

- [2. Product Goal](01-product-goal.md#2-product-goal)
- [3. Design Principles](01-product-goal.md#3-design-principles)
- [4. Target Completion Time](01-product-goal.md#4-target-completion-time)
- [5. Entry Condition](01-product-goal.md#5-entry-condition)
- [6. Overall Flow](01-product-goal.md#6-overall-flow)
- [7. Step Progress](01-product-goal.md#7-step-progress)
- [8. Welcome Screen](01-product-goal.md#8-welcome-screen)
- [9. Primary Goal](01-product-goal.md#9-primary-goal)
- [10. Basic Profile](01-product-goal.md#10-basic-profile)
- [11. Age](01-product-goal.md#11-age)
- [12. Physiological Input](01-product-goal.md#12-physiological-input)
- [13. Units](01-product-goal.md#13-units)

### [Part 2 — 14. Body Profile](02-body-profile.md)

- [14. Body Profile](02-body-profile.md#14-body-profile)
- [15. Target Weight](02-body-profile.md#15-target-weight)
- [16. Activity Level](02-body-profile.md#16-activity-level)
- [17. Training Experience](02-body-profile.md#17-training-experience)
- [18. Workout Location](02-body-profile.md#18-workout-location)
- [19. Available Equipment](02-body-profile.md#19-available-equipment)
- [20. Workout Frequency](02-body-profile.md#20-workout-frequency)
- [21. Workout Duration](02-body-profile.md#21-workout-duration)
- [22. Workout Preferences](02-body-profile.md#22-workout-preferences)
- [23. Nutrition Introduction](02-body-profile.md#23-nutrition-introduction)
- [24. Nutrition Style](02-body-profile.md#24-nutrition-style)
- [25. Vietnamese Food Context](02-body-profile.md#25-vietnamese-food-context)
- [26. Food Restrictions](02-body-profile.md#26-food-restrictions)

### [Part 3 — 27. Lifestyle](03-lifestyle.md)

- [27. Lifestyle](03-lifestyle.md#27-lifestyle)
- [28. Typical Sleep](03-lifestyle.md#28-typical-sleep)
- [29. Schedule](03-lifestyle.md#29-schedule)
- [30. Review Screen](03-lifestyle.md#30-review-screen)
- [31. Generate Plan](03-lifestyle.md#31-generate-plan)
- [32. Plan Generation Loading](03-lifestyle.md#32-plan-generation-loading)
- [33. Plan Ready](03-lifestyle.md#33-plan-ready)
- [34. Completion](03-lifestyle.md#34-completion)
- [35. Save Progress](03-lifestyle.md#35-save-progress)
- [36. Resume Onboarding](03-lifestyle.md#36-resume-onboarding)
- [37. Skip Behavior](03-lifestyle.md#37-skip-behavior)
- [38. Data Model](03-lifestyle.md#38-data-model)
- [39. API](03-lifestyle.md#39-api)
- [40. Get Onboarding State](03-lifestyle.md#40-get-onboarding-state)

### [Part 4 — 41. Save Onboarding](04-save-onboarding.md)

- [41. Save Onboarding](04-save-onboarding.md#41-save-onboarding)
- [42. Complete Onboarding](04-save-onboarding.md#42-complete-onboarding)
- [43. API Architecture](04-save-onboarding.md#43-api-architecture)
- [44. Validation](04-save-onboarding.md#44-validation)
- [45. Mobile UX](04-save-onboarding.md#45-mobile-ux)
- [46. Web UX](04-save-onboarding.md#46-web-ux)
- [47. Visual Design](04-save-onboarding.md#47-visual-design)
- [48. Interaction States](04-save-onboarding.md#48-interaction-states)
- [49. Error Handling](04-save-onboarding.md#49-error-handling)
- [50. Privacy](04-save-onboarding.md#50-privacy)
- [51. Health Safety](04-save-onboarding.md#51-health-safety)
- [52. Accessibility](04-save-onboarding.md#52-accessibility)
- [53. Analytics](04-save-onboarding.md#53-analytics)

### [Part 5 — 54. Exit Handling](05-exit-handling.md)

- [54. Exit Handling](05-exit-handling.md#54-exit-handling)
- [55. Editing After Onboarding](05-exit-handling.md#55-editing-after-onboarding)
- [56. Suggested Mobile Structure](05-exit-handling.md#56-suggested-mobile-structure)
- [57. Suggested Web Structure](05-exit-handling.md#57-suggested-web-structure)
- [58. Shared Contracts](05-exit-handling.md#58-shared-contracts)
- [59. Testing](05-exit-handling.md#59-testing)
- [60. Onboarding State Machine](05-exit-handling.md#60-onboarding-state-machine)
- [61. Initial Plan Boundary](05-exit-handling.md#61-initial-plan-boundary)
- [62. Out of Scope](05-exit-handling.md#62-out-of-scope)
- [63. Acceptance Criteria](05-exit-handling.md#63-acceptance-criteria)
- [64. Implementation Workflow](05-exit-handling.md#64-implementation-workflow)

### [Part 6 — 65. Definition of Done](06-definition-of-done.md)

- [65. Definition of Done](06-definition-of-done.md#65-definition-of-done)
