# AIVO Nutrition Feature

> Status: Implemented
> The endpoints the Worker serves: [`docs/features/api-reference/README.md`](../api-reference/README.md#61-the-endpoints-of-the-api)

## 1. Overview

AIVO Nutrition helps users understand what they eat and make better food decisions without requiring tedious manual calorie tracking.

The feature combines:

1. Food photo capture
2. AI food recognition
3. Nutrition estimation
4. Manual confirmation and correction
5. Daily nutrition tracking
6. Meal recommendations
7. Budget-aware recommendations
8. Time-aware recommendations
9. Goal-aware recommendations
10. Personalized meal planning

Core experience:

```text
Capture Food
     ↓
AI Understands Meal
     ↓
Estimate Foods + Portions
     ↓
User Confirms
     ↓
Calculate Nutrition
     ↓
Add to Daily Diary
     ↓
Compare Against Daily Target
     ↓
Recommend Next Meal
```

Meal planning:

```text
User Goal
+
Nutrition Target
+
Food Preferences
+
Budget
+
Available Time
+
Vietnamese Food Context
        ↓
AIVO Meal Planner
        ↓
Daily / Weekly Meal Plan
```

Supported clients:

```text
apps/mobile
apps/web
```

Primary experience:

```text
apps/mobile
```

Backend:

```text
apps/api
Hono
Cloudflare Workers
```

AI inference:

```text
Cloudflare Workers AI
```

## Contents

This document is split into 8 parts. Every section links to its place.

### [Part 1 — 2. Product Goals](01-product-goals.md)

- [2. Product Goals](01-product-goals.md#2-product-goals)
- [3. Design Principles](01-product-goals.md#3-design-principles)
- [4. Primary Navigation](01-product-goals.md#4-primary-navigation)
- [5. Nutrition Home](01-product-goals.md#5-nutrition-home)
- [6. Nutrition Targets](01-product-goals.md#6-nutrition-targets)
- [7. Food Capture](01-product-goals.md#7-food-capture)
- [8. Capture Guidance](01-product-goals.md#8-capture-guidance)
- [9. Food Image Upload](01-product-goals.md#9-food-image-upload)
- [10. Food Image Privacy](01-product-goals.md#10-food-image-privacy)
- [11. Food Analysis Architecture](01-product-goals.md#11-food-analysis-architecture)
- [12. Cloudflare Workers AI](01-product-goals.md#12-cloudflare-workers-ai)

### [Part 2 — 13. AI Model Strategy](02-ai-model-strategy.md)

- [13. AI Model Strategy](02-ai-model-strategy.md#13-ai-model-strategy)
- [14. Model Routing](02-ai-model-strategy.md#14-model-routing)
- [15. AI Cost Control](02-ai-model-strategy.md#15-ai-cost-control)
- [16. Vision Output](02-ai-model-strategy.md#16-vision-output)
- [17. Confidence](02-ai-model-strategy.md#17-confidence)
- [18. Analysis UI](02-ai-model-strategy.md#18-analysis-ui)
- [19. User Confirmation](02-ai-model-strategy.md#19-user-confirmation)
- [20. Portion Estimation](02-ai-model-strategy.md#20-portion-estimation)
- [21. Nutrition Data Resolution](02-ai-model-strategy.md#21-nutrition-data-resolution)
- [22. Meal Record](02-ai-model-strategy.md#22-meal-record)

### [Part 3 — 23. Daily Nutrition](03-daily-nutrition.md)

- [23. Daily Nutrition](03-daily-nutrition.md#23-daily-nutrition)
- [24. Nutrition Progress](03-daily-nutrition.md#24-nutrition-progress)
- [25. Meal Recommendation](03-daily-nutrition.md#25-meal-recommendation)
- [26. Recommendation Constraints](03-daily-nutrition.md#26-recommendation-constraints)
- [27. Recommendation Example](03-daily-nutrition.md#27-recommendation-example)
- [28. Recommendation Ranking](03-daily-nutrition.md#28-recommendation-ranking)
- [29. Recommendation Architecture](03-daily-nutrition.md#29-recommendation-architecture)
- [30. Recommendation UI](03-daily-nutrition.md#30-recommendation-ui)
- [31. Recommendation Reasons](03-daily-nutrition.md#31-recommendation-reasons)
- [32. Budget Model](03-daily-nutrition.md#32-budget-model)

### [Part 4 — 33. Price Data](04-price-data.md)

- [33. Price Data](04-price-data.md#33-price-data)
- [34. Time Model](04-price-data.md#34-time-model)
- [35. Meal Planning](04-price-data.md#35-meal-planning)
- [36. Meal Planning Inputs](04-price-data.md#36-meal-planning-inputs)
- [37. Meal Planning Setup](04-price-data.md#37-meal-planning-setup)
- [38. Weekly Meal Plan](04-price-data.md#38-weekly-meal-plan)
- [39. Daily Plan Summary](04-price-data.md#39-daily-plan-summary)
- [40. Plan Optimization](04-price-data.md#40-plan-optimization)
- [41. AI Role in Meal Planning](04-price-data.md#41-ai-role-in-meal-planning)
- [42. Meal Replacement](04-price-data.md#42-meal-replacement)
- [43. Swap Example](04-price-data.md#43-swap-example)
- [44. Meal Completion](04-price-data.md#44-meal-completion)
- [45. Scan + Meal Plan Integration](04-price-data.md#45-scan--meal-plan-integration)

### [Part 5 — 46. Adaptive Planning](05-adaptive-planning.md)

- [46. Adaptive Planning](05-adaptive-planning.md#46-adaptive-planning)
- [47. Food Search and Manual Entry](05-adaptive-planning.md#47-food-search-and-manual-entry)
- [48. Saved Meals](05-adaptive-planning.md#48-saved-meals)
- [49. Recent Foods](05-adaptive-planning.md#49-recent-foods)
- [50. Recommendation Preference Learning](05-adaptive-planning.md#50-recommendation-preference-learning)
- [51. API Design](05-adaptive-planning.md#51-api-design)
- [52. Scan API](05-adaptive-planning.md#52-scan-api)
- [53. Scan Response](05-adaptive-planning.md#53-scan-response)
- [54. Recommendation API](05-adaptive-planning.md#54-recommendation-api)
- [55. Meal Plan API](05-adaptive-planning.md#55-meal-plan-api)
- [56. Data Architecture](05-adaptive-planning.md#56-data-architecture)
- [57. AI Cache](05-adaptive-planning.md#57-ai-cache)
- [58. AI Observability](05-adaptive-planning.md#58-ai-observability)

### [Part 6 — 59. Model Evaluation](06-model-evaluation.md)

- [59. Model Evaluation](06-model-evaluation.md#59-model-evaluation)
- [60. Model Selection Configuration](06-model-evaluation.md#60-model-selection-configuration)
- [61. Cost Budget](06-model-evaluation.md#61-cost-budget)
- [62. Recommendation AI](06-model-evaluation.md#62-recommendation-ai)
- [63. Safety](06-model-evaluation.md#63-safety)
- [64. Extreme Targets](06-model-evaluation.md#64-extreme-targets)
- [65. UI Design](06-model-evaluation.md#65-ui-design)
- [66. Nutrition Navigation UX](06-model-evaluation.md#66-nutrition-navigation-ux)
- [67. Empty State](06-model-evaluation.md#67-empty-state)
- [68. Loading State](06-model-evaluation.md#68-loading-state)
- [69. Scan Failure](06-model-evaluation.md#69-scan-failure)
- [70. Recommendation Empty State](06-model-evaluation.md#70-recommendation-empty-state)
- [71. Meal Plan Failure](06-model-evaluation.md#71-meal-plan-failure)
- [72. Accessibility](06-model-evaluation.md#72-accessibility)

### [Part 7 — 73. Analytics](07-analytics.md)

- [73. Analytics](07-analytics.md#73-analytics)
- [74. Testing](07-analytics.md#74-testing)
- [75. Nutrition Calculation Tests](07-analytics.md#75-nutrition-calculation-tests)
- [76. Recommendation Tests](07-analytics.md#76-recommendation-tests)
- [77. Meal Plan Tests](07-analytics.md#77-meal-plan-tests)
- [78. Web E2E](07-analytics.md#78-web-e2e)
- [79. Mobile Verification](07-analytics.md#79-mobile-verification)
- [80. Suggested Backend Structure](07-analytics.md#80-suggested-backend-structure)
- [81. Suggested Mobile Structure](07-analytics.md#81-suggested-mobile-structure)
- [82. Model Provider Boundary](07-analytics.md#82-model-provider-boundary)
- [83. Cloudflare Architecture](07-analytics.md#83-cloudflare-architecture)
- [84. Current Workers AI Cost Strategy](07-analytics.md#84-current-workers-ai-cost-strategy)
- [85. MVP Scope](07-analytics.md#85-mvp-scope)
- [86. Phase 2](07-analytics.md#86-phase-2)

### [Part 8 — 87. Out of Scope](08-out-of-scope.md)

- [87. Out of Scope](08-out-of-scope.md#87-out-of-scope)
- [88. Acceptance Criteria](08-out-of-scope.md#88-acceptance-criteria)
- [89. Implementation Workflow](08-out-of-scope.md#89-implementation-workflow)
- [90. Definition of Done](08-out-of-scope.md#90-definition-of-done)
- [Appendix A. Implementation Notes (2026-11-12)](08-out-of-scope.md#appendix-a-implementation-notes-2026-11-12)
