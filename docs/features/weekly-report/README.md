# AIVO Weekly Report

> Status: Implemented (Phase 1 / MVP)
> Implementation notes: [`docs/features/weekly-report/implementation.md`](implementation.md)

## 1. Overview

AIVO Weekly Report automatically generates a personalized weekly health and fitness summary for each user.

The report combines:

- Workout activity
- Nutrition
- Daily Missions
- Streak
- Body metrics
- Recovery
- Sleep
- Steps / activity
- Goals
- AI analysis
- Previous-week trends

The report is delivered through:

1. Email
2. In-app Weekly Report

Core loop:

User Activity
↓
Weekly Data Aggregation
↓
Analysis Engine
↓
AI Insight
↓
Weekly Report
↓
Email + In-App
↓
Next Week Recommendations

## Contents

This document is split into 4 parts. Every section links to its place.

### [Part 1 — 2. Goals](01-goals.md)

- [2. Goals](01-goals.md#2-goals)
- [3. Report Schedule](01-goals.md#3-report-schedule)
- [4. Email Subject](01-goals.md#4-email-subject)
- [5. Email Structure](01-goals.md#5-email-structure)
- [6. Weekly Summary](01-goals.md#6-weekly-summary)
- [7. Workout Summary](01-goals.md#7-workout-summary)
- [8. Nutrition Summary](01-goals.md#8-nutrition-summary)
- [9. Daily Missions & Streak](01-goals.md#9-daily-missions--streak)
- [10. Goal Progress](01-goals.md#10-goal-progress)
- [11. Body Metrics](01-goals.md#11-body-metrics)

### [Part 2 — 12. Activity](02-activity.md)

- [12. Activity](02-activity.md#12-activity)
- [13. Recovery](02-activity.md#13-recovery)
- [14. Weekly Trend](02-activity.md#14-weekly-trend)
- [15. AI Weekly Insight](02-activity.md#15-ai-weekly-insight)
- [16. Insight Priority](02-activity.md#16-insight-priority)
- [17. Achievement Highlight](02-activity.md#17-achievement-highlight)
- [18. Improvement Area](02-activity.md#18-improvement-area)
- [19. Next Week Focus](02-activity.md#19-next-week-focus)
- [20. Weekly Score](02-activity.md#20-weekly-score)
- [21. Email CTA](02-activity.md#21-email-cta)
- [22. In-App Weekly Report](02-activity.md#22-in-app-weekly-report)
- [23. Report History](02-activity.md#23-report-history)
- [24. Missing Data](02-activity.md#24-missing-data)

### [Part 3 — 25. AI Architecture](03-ai-architecture.md)

- [25. AI Architecture](03-ai-architecture.md#25-ai-architecture)
- [26. AI Input](03-ai-architecture.md#26-ai-input)
- [27. AI Output](03-ai-architecture.md#27-ai-output)
- [28. AI Safety Rules](03-ai-architecture.md#28-ai-safety-rules)
- [29. Email Delivery](03-ai-architecture.md#29-email-delivery)
- [30. Email Preferences](03-ai-architecture.md#30-email-preferences)
- [31. Weekly Report Data Model](03-ai-architecture.md#31-weekly-report-data-model)
- [32. Idempotency](03-ai-architecture.md#32-idempotency)
- [33. Scheduler](03-ai-architecture.md#33-scheduler)
- [34. Email Rendering](03-ai-architecture.md#34-email-rendering)
- [35. Privacy](03-ai-architecture.md#35-privacy)

### [Part 4 — 36. Notifications](04-notifications.md)

- [36. Notifications](04-notifications.md#36-notifications)
- [37. Empty Week](04-notifications.md#37-empty-week)
- [38. First Weekly Report](04-notifications.md#38-first-weekly-report)
- [39. MVP](04-notifications.md#39-mvp)
- [40. Acceptance Criteria](04-notifications.md#40-acceptance-criteria)
- [41. AIVO Feedback Loop](04-notifications.md#41-aivo-feedback-loop)
