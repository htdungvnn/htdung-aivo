# AIVO — Analysis & Insights Feature Design

> Status: Implemented
> Feature: Analysis & Insights
> Platforms: Expo Mobile + Next.js Web
> Backend: Hono on Cloudflare Workers
> Storage: Cloudflare D1
> AI Integration: AIVO AI Coach
> Purpose: Calculate user data deterministically and transform it into charts, trends, insights, body state and AI Coach context.
> Implementation notes: [`docs/features/analysis/implementation.md`](implementation.md)

## Contents

This document is split into 11 parts. Every section links to its place.

### [Part 1 — 1. Overview](01-overview.md)

- [1. Overview](01-overview.md#1-overview)
- [2. Core Principle](01-overview.md#2-core-principle)
- [3. Architecture](01-overview.md#3-architecture)
- [4. Analysis Domains](01-overview.md#4-analysis-domains)
- [5. Overview Dashboard](01-overview.md#5-overview-dashboard)
- [6. Time Range](01-overview.md#6-time-range)
- [7. Standard Metric Result](01-overview.md#7-standard-metric-result)
- [8. Body Analytics](01-overview.md#8-body-analytics)
- [9. Weight Change](01-overview.md#9-weight-change)

### [Part 2 — 10. Weight Trend Chart](02-weight-trend-chart.md)

- [10. Weight Trend Chart](02-weight-trend-chart.md#10-weight-trend-chart)
- [11. 7-Day Moving Average](02-weight-trend-chart.md#11-7-day-moving-average)
- [12. BMI](02-weight-trend-chart.md#12-bmi)
- [13. Goal Progress](02-weight-trend-chart.md#13-goal-progress)
- [14. Nutrition Analytics](02-weight-trend-chart.md#14-nutrition-analytics)
- [15. Daily Calorie Balance](02-weight-trend-chart.md#15-daily-calorie-balance)
- [16. Calories Chart](02-weight-trend-chart.md#16-calories-chart)
- [17. Calorie Adherence](02-weight-trend-chart.md#17-calorie-adherence)
- [18. Protein Analytics](02-weight-trend-chart.md#18-protein-analytics)
- [19. Macro Distribution](02-weight-trend-chart.md#19-macro-distribution)
- [20. Workout Analytics](02-weight-trend-chart.md#20-workout-analytics)
- [21. Workout Completion](02-weight-trend-chart.md#21-workout-completion)

### [Part 3 — 22. Workout Frequency](03-workout-frequency.md)

- [22. Workout Frequency](03-workout-frequency.md#22-workout-frequency)
- [23. Workout Duration](03-workout-frequency.md#23-workout-duration)
- [24. Training Volume](03-workout-frequency.md#24-training-volume)
- [25. Exercise Progress](03-workout-frequency.md#25-exercise-progress)
- [26. MediaPipe Analytics](03-workout-frequency.md#26-mediapipe-analytics)
- [27. Valid Rep Rate](03-workout-frequency.md#27-valid-rep-rate)
- [28. Movement Quality](03-workout-frequency.md#28-movement-quality)
- [29. Movement Quality Chart](03-workout-frequency.md#29-movement-quality-chart)
- [30. Form Issue Analytics](03-workout-frequency.md#30-form-issue-analytics)
- [31. Form Issue Trend](03-workout-frequency.md#31-form-issue-trend)
- [32. Session Load](03-workout-frequency.md#32-session-load)
- [33. Training Load Chart](03-workout-frequency.md#33-training-load-chart)

### [Part 4 — 34. Muscle Group Load](04-muscle-group-load.md)

- [34. Muscle Group Load](04-muscle-group-load.md#34-muscle-group-load)
- [35. Muscle Load UI](04-muscle-group-load.md#35-muscle-load-ui)
- [36. Recovery Analytics](04-muscle-group-load.md#36-recovery-analytics)
- [37. Recovery State](04-muscle-group-load.md#37-recovery-state)
- [38. Muscle Recovery](04-muscle-group-load.md#38-muscle-recovery)
- [39. Recovery Visualization](04-muscle-group-load.md#39-recovery-visualization)
- [40. Activity Analytics](04-muscle-group-load.md#40-activity-analytics)
- [41. Steps Chart](04-muscle-group-load.md#41-steps-chart)
- [42. Trend Engine](04-muscle-group-load.md#42-trend-engine)
- [43. Period Comparison](04-muscle-group-load.md#43-period-comparison)
- [44. Percentage Change](04-muscle-group-load.md#44-percentage-change)
- [45. Trend Stability](04-muscle-group-load.md#45-trend-stability)
- [46. Missing Data](04-muscle-group-load.md#46-missing-data)

### [Part 5 — 47. Data Completeness](05-data-completeness.md)

- [47. Data Completeness](05-data-completeness.md#47-data-completeness)
- [48. Insight Engine](05-data-completeness.md#48-insight-engine)
- [49. Insight Data Model](05-data-completeness.md#49-insight-data-model)
- [50. Insight Example](05-data-completeness.md#50-insight-example)
- [51. Insight Priority](05-data-completeness.md#51-insight-priority)
- [52. Chart Types](05-data-completeness.md#52-chart-types)
- [53. Chart Data Contract](05-data-completeness.md#53-chart-data-contract)
- [54. Chart UX Rules](05-data-completeness.md#54-chart-ux-rules)
- [55. Chart Empty State](05-data-completeness.md#55-chart-empty-state)
- [56. Analysis Navigation](05-data-completeness.md#56-analysis-navigation)
- [57. Overview UI](05-data-completeness.md#57-overview-ui)

### [Part 6 — 58. API Design](06-api-design.md)

- [58. API Design](06-api-design.md#58-api-design)
- [59. Overview API Response](06-api-design.md#59-overview-api-response)
- [60. Metric Registry](06-api-design.md#60-metric-registry)
- [61. Backend Structure](06-api-design.md#61-backend-structure)
- [62. Data Ownership](06-api-design.md#62-data-ownership)
- [63. Daily Metrics Projection](06-api-design.md#63-daily-metrics-projection)
- [64. Domain Event Flow](06-api-design.md#64-domain-event-flow)
- [65. Historical Recalculation](06-api-design.md#65-historical-recalculation)
- [66. AI Coach Integration](06-api-design.md#66-ai-coach-integration)

### [Part 7 — 67. Insights vs Recommendations](07-insights-vs-recommendations.md)

- [67. Insights vs Recommendations](07-insights-vs-recommendations.md#67-insights-vs-recommendations)
- [68. AI Recommendation Flow](07-insights-vs-recommendations.md#68-ai-recommendation-flow)
- [69. Data Confidence](07-insights-vs-recommendations.md#69-data-confidence)
- [70. Caching](07-insights-vs-recommendations.md#70-caching)
- [71. Long Range Aggregation](07-insights-vs-recommendations.md#71-long-range-aggregation)
- [72. Privacy](07-insights-vs-recommendations.md#72-privacy)
- [73. Error Handling](07-insights-vs-recommendations.md#73-error-handling)
- [74. Testing](07-insights-vs-recommendations.md#74-testing)
- [75. Formula Tests](07-insights-vs-recommendations.md#75-formula-tests)
- [76. MVP](07-insights-vs-recommendations.md#76-mvp)
- [77. Not MVP](07-insights-vs-recommendations.md#77-not-mvp)

### [Part 8 — 78. Phase 2](08-phase-2.md)

- [78. Phase 2](08-phase-2.md#78-phase-2)
- [79. Correlation Is Not Causation](08-phase-2.md#79-correlation-is-not-causation)
- [80. Engineering Rules](08-phase-2.md#80-engineering-rules)
- [81. Cursor / Agent Rules](08-phase-2.md#81-cursor--agent-rules)
- [82. Implementation Order](08-phase-2.md#82-implementation-order)
- [83. Definition of Done](08-phase-2.md#83-definition-of-done)
- [84. Final System Architecture](08-phase-2.md#84-final-system-architecture)
- [85. Responsibility Boundary](08-phase-2.md#85-responsibility-boundary)
- [86. Final Principle](08-phase-2.md#86-final-principle)

### [Part 9 — Visualization Technology Stack](09-visualization-technology-stack.md)

- [Visualization Technology Stack](09-visualization-technology-stack.md#visualization-technology-stack)
- [Web Chart Library](09-visualization-technology-stack.md#web-chart-library)
- [Shared Chart Contract](09-visualization-technology-stack.md#shared-chart-contract)
- [Chart Selection by Metric](09-visualization-technology-stack.md#chart-selection-by-metric)
- [Weight Visualization](09-visualization-technology-stack.md#weight-visualization)
- [Calorie Visualization](09-visualization-technology-stack.md#calorie-visualization)

### [Part 10 — Protein Visualization](10-protein-visualization.md)

- [Protein Visualization](10-protein-visualization.md#protein-visualization)
- [Training Load Visualization](10-protein-visualization.md#training-load-visualization)
- [Movement Quality Visualization](10-protein-visualization.md#movement-quality-visualization)
- [Form Issue Visualization](10-protein-visualization.md#form-issue-visualization)
- [Muscle Load Visualization](10-protein-visualization.md#muscle-load-visualization)
- [Future Body Heatmap](10-protein-visualization.md#future-body-heatmap)
- [Recovery Visualization](10-protein-visualization.md#recovery-visualization)
- [Tooltip System](10-protein-visualization.md#tooltip-system)
- [Chart Theme](10-protein-visualization.md#chart-theme)
- [Health Visualization Colors](10-protein-visualization.md#health-visualization-colors)
- [Chart Accessibility](10-protein-visualization.md#chart-accessibility)

### [Part 11 — Chart Performance](11-chart-performance.md)

- [Chart Performance](11-chart-performance.md#chart-performance)
- [Mobile Performance](11-chart-performance.md#mobile-performance)
- [Visualization Component Boundary](11-chart-performance.md#visualization-component-boundary)
- [Recommended Package Structure](11-chart-performance.md#recommended-package-structure)
- [Visualization Engineering Rules](11-chart-performance.md#visualization-engineering-rules)
- [Appendix A. Implementation Notes (2026-11-14)](11-chart-performance.md#appendix-a-implementation-notes-2026-11-14)
