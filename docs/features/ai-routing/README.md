# AIVO AI Model Routing & Cost Optimization Feature

> Status: Phase 1 implemented
> The routing package and the registry exist (`packages/ai` and
> `apps/api/src/features/ai/`), the model identifiers live in one file, and
> every feature that needs an inference goes through the router. The usage
> of the inferences is recorded in D1.
> Implementation notes: [`docs/features/ai-routing/implementation.md`](implementation.md)
> Implementation plan: [`docs/plans/2026-11-15-ai-routing.md`](../../plans/2026-11-15-ai-routing.md)

## 1. Overview

AIVO should NOT use one AI model for every feature.

Different features have different requirements:

- Text generation
- Reasoning
- Structured JSON generation
- Nutrition analysis
- Schedule planning
- Image understanding
- Embeddings
- Classification
- Safety
- AI Coach conversations

The goal is:

> Use the cheapest model that can reliably complete each task.

AIVO should dynamically route AI requests based on:

```text
Feature
+
Task Type
+
Required Capability
+
Complexity
+
Input Modality
+
Quality Requirement
+
Latency Requirement
+
Estimated Cost
      ↓
Model Router
      ↓
Cheapest Suitable Model
```

Primary inference platform:

```text
Cloudflare Workers AI
```

Cloudflare currently provides a free allocation of:

```text
10,000 Neurons / day
```

Usage above the free allocation on Workers Paid is:

```text
$0.011 / 1,000 Neurons
```

Model prices change over time, so prices MUST NOT be hardcoded into business logic.

## Contents

This document is split into 6 parts. Every section links to its place.

### [Part 1 — 2. Core Principle](01-core-principle.md)

- [2. Core Principle](01-core-principle.md#2-core-principle)
- [3. Architecture](01-core-principle.md#3-architecture)
- [4. AI Model Router](01-core-principle.md#4-ai-model-router)
- [5. Model Registry](01-core-principle.md#5-model-registry)
- [6. Cost-First Routing](01-core-principle.md#6-cost-first-routing)
- [7. Current Low-Cost Cloudflare Baseline](01-core-principle.md#7-current-low-cost-cloudflare-baseline)
- [8. Feature-Level Model Strategy](01-core-principle.md#8-feature-level-model-strategy)
- [9. Onboarding](01-core-principle.md#9-onboarding)
- [10. Nutrition](01-core-principle.md#10-nutrition)

### [Part 2 — 11. Nutrition Image Analysis](02-nutrition-image-analysis.md)

- [11. Nutrition Image Analysis](02-nutrition-image-analysis.md#11-nutrition-image-analysis)
- [12. Nutrition Recommendation](02-nutrition-image-analysis.md#12-nutrition-recommendation)
- [13. Meal Planning](02-nutrition-image-analysis.md#13-meal-planning)
- [14. Workout Planning](02-nutrition-image-analysis.md#14-workout-planning)
- [15. Realtime Workout Coach](02-nutrition-image-analysis.md#15-realtime-workout-coach)
- [16. Schedule Planning](02-nutrition-image-analysis.md#16-schedule-planning)
- [17. Schedule Replanning](02-nutrition-image-analysis.md#17-schedule-replanning)
- [18. AI Coach](02-nutrition-image-analysis.md#18-ai-coach)
- [19. Coach Intent Detection](02-nutrition-image-analysis.md#19-coach-intent-detection)
- [20. Coach Simple Conversation](02-nutrition-image-analysis.md#20-coach-simple-conversation)

### [Part 3 — 21. Coach Complex Reasoning](03-coach-complex-reasoning.md)

- [21. Coach Complex Reasoning](03-coach-complex-reasoning.md#21-coach-complex-reasoning)
- [22. Analytics](03-coach-complex-reasoning.md#22-analytics)
- [23. Weekly Reports](03-coach-complex-reasoning.md#23-weekly-reports)
- [24. Daily Missions](03-coach-complex-reasoning.md#24-daily-missions)
- [25. Embeddings](03-coach-complex-reasoning.md#25-embeddings)
- [26. Safety Classification](03-coach-complex-reasoning.md#26-safety-classification)
- [27. Recommended Model Tiers](03-coach-complex-reasoning.md#27-recommended-model-tiers)
- [28. Example Tier Configuration](03-coach-complex-reasoning.md#28-example-tier-configuration)
- [29. Feature Model Mapping](03-coach-complex-reasoning.md#29-feature-model-mapping)
- [30. Routing Request](03-coach-complex-reasoning.md#30-routing-request)
- [31. Routing Example](03-coach-complex-reasoning.md#31-routing-example)

### [Part 4 — 32. Schedule Example](04-schedule-example.md)

- [32. Schedule Example](04-schedule-example.md#32-schedule-example)
- [33. AI Coach Example](04-schedule-example.md#33-ai-coach-example)
- [34. Escalation](04-schedule-example.md#34-escalation)
- [35. Fallback Strategy](04-schedule-example.md#35-fallback-strategy)
- [36. Quality Validation](04-schedule-example.md#36-quality-validation)
- [37. Cost Estimation](04-schedule-example.md#37-cost-estimation)
- [38. Cost Budget Per Feature](04-schedule-example.md#38-cost-budget-per-feature)
- [39. User-Level AI Budget](04-schedule-example.md#39-user-level-ai-budget)
- [40. Prompt Optimization](04-schedule-example.md#40-prompt-optimization)
- [41. Cache Strategy](04-schedule-example.md#41-cache-strategy)

### [Part 5 — 42. AI Gateway](05-ai-gateway.md)

- [42. AI Gateway](05-ai-gateway.md#42-ai-gateway)
- [43. Model Configuration](05-ai-gateway.md#43-model-configuration)
- [44. Feature Policy Configuration](05-ai-gateway.md#44-feature-policy-configuration)
- [45. Observability](05-ai-gateway.md#45-observability)
- [46. AI Cost Dashboard](05-ai-gateway.md#46-ai-cost-dashboard)
- [47. Cost Alerts](05-ai-gateway.md#47-cost-alerts)
- [48. Model Benchmarking](05-ai-gateway.md#48-model-benchmarking)
- [49. Model Selection Rule](05-ai-gateway.md#49-model-selection-rule)
- [50. Automatic Model Evaluation](05-ai-gateway.md#50-automatic-model-evaluation)
- [51. Dynamic Model Replacement](05-ai-gateway.md#51-dynamic-model-replacement)

### [Part 6 — 52. Model Pricing Refresh](06-model-pricing-refresh.md)

- [52. Model Pricing Refresh](06-model-pricing-refresh.md#52-model-pricing-refresh)
- [53. Free Allocation Optimization](06-model-pricing-refresh.md#53-free-allocation-optimization)
- [54. Failure Handling](06-model-pricing-refresh.md#54-failure-handling)
- [55. Graceful Degradation](06-model-pricing-refresh.md#55-graceful-degradation)
- [56. Privacy](06-model-pricing-refresh.md#56-privacy)
- [57. Recommended AIVO Routing Summary](06-model-pricing-refresh.md#57-recommended-aivo-routing-summary)
- [58. Recommended Feature Matrix](06-model-pricing-refresh.md#58-recommended-feature-matrix)
- [59. MVP](06-model-pricing-refresh.md#59-mvp)
- [60. Phase 2](06-model-pricing-refresh.md#60-phase-2)
- [61. Phase 3](06-model-pricing-refresh.md#61-phase-3)
- [62. Final Principle](06-model-pricing-refresh.md#62-final-principle)
