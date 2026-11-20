# AIVO Schedule Feature

> Status: Implemented (Phase 1 / MVP)
> Implementation notes: [`docs/features/schedule/implementation.md`](implementation.md)

## 1. Overview

The Schedule feature is an AI-powered daily and weekly planner that automatically creates a personalized wellness schedule based on:

- User profile
- Health and fitness goals
- Daily availability
- Workout history
- Nutrition history
- Sleep and recovery data
- User habits
- Daily missions
- User preferences
- Previous schedule behavior

AIVO should not behave like a traditional calendar.

Instead:

```text
User Information
      ↓
Goals
      ↓
Availability
      ↓
Historical Data
      ↓
AI Planning
      ↓
Daily / Weekly Schedule
      ↓
User Activity
      ↓
Tracking
      ↓
Adaptive Replanning
```

The schedule can contain:

- Workout sessions
- Meals
- Hydration reminders
- Sleep targets
- Recovery sessions
- Walking / movement
- Daily missions
- AI Coach sessions
- Wellness reminders

> AIVO decides what the user should do, when they should do it, and continuously adapts the plan based on real behavior.

## Contents

This document is split into 6 parts. Every section links to its place.

### [Part 1 — 2. Goals](01-goals.md)

- [2. Goals](01-goals.md#2-goals)
- [3. Schedule Architecture](01-goals.md#3-schedule-architecture)
- [4. User Data Used for Planning](01-goals.md#4-user-data-used-for-planning)
- [5. User Goals](01-goals.md#5-user-goals)
- [6. User Availability](01-goals.md#6-user-availability)
- [7. User Preferences](01-goals.md#7-user-preferences)
- [8. Planning Context](01-goals.md#8-planning-context)
- [9. AI Planning Strategy](01-goals.md#9-ai-planning-strategy)
- [10. AI Schedule Generation](01-goals.md#10-ai-schedule-generation)

### [Part 2 — 11. Schedule Types](02-schedule-types.md)

- [11. Schedule Types](02-schedule-types.md#11-schedule-types)
- [12. Schedule Item Model](02-schedule-types.md#12-schedule-item-model)
- [13. Relationship With Other Features](02-schedule-types.md#13-relationship-with-other-features)
- [14. Daily Schedule](02-schedule-types.md#14-daily-schedule)
- [15. Weekly Schedule](02-schedule-types.md#15-weekly-schedule)
- [16. AI Planning Reason](02-schedule-types.md#16-ai-planning-reason)
- [17. Adaptive Scheduling](02-schedule-types.md#17-adaptive-scheduling)
- [18. Missed Activities](02-schedule-types.md#18-missed-activities)
- [19. Partial Replanning](02-schedule-types.md#19-partial-replanning)

### [Part 3 — 20. Replanning Triggers](03-replanning-triggers.md)

- [20. Replanning Triggers](03-replanning-triggers.md#20-replanning-triggers)
- [21. Recovery-Aware Planning](03-replanning-triggers.md#21-recovery-aware-planning)
- [22. Nutrition Integration](03-replanning-triggers.md#22-nutrition-integration)
- [23. Workout Integration](03-replanning-triggers.md#23-workout-integration)
- [24. Daily Mission Integration](03-replanning-triggers.md#24-daily-mission-integration)
- [25. AI Coach Integration](03-replanning-triggers.md#25-ai-coach-integration)
- [26. Natural Language Scheduling](03-replanning-triggers.md#26-natural-language-scheduling)
- [27. Manual Scheduling](03-replanning-triggers.md#27-manual-scheduling)
- [28. Locked Schedule](03-replanning-triggers.md#28-locked-schedule)

### [Part 4 — 29. Conflict Detection](04-conflict-detection.md)

- [29. Conflict Detection](04-conflict-detection.md#29-conflict-detection)
- [30. Calendar Integration](04-conflict-detection.md#30-calendar-integration)
- [31. Notifications](04-conflict-detection.md#31-notifications)
- [32. Schedule Learning](04-conflict-detection.md#32-schedule-learning)
- [33. AI Cost Optimization](04-conflict-detection.md#33-ai-cost-optimization)
- [34. AI Output Requirements](04-conflict-detection.md#34-ai-output-requirements)
- [35. Validation Pipeline](04-conflict-detection.md#35-validation-pipeline)
- [36. Safety Rules](04-conflict-detection.md#36-safety-rules)
- [37. Behavior Tracking](04-conflict-detection.md#37-behavior-tracking)

### [Part 5 — 38. Analytics Integration](05-analytics-integration.md)

- [38. Analytics Integration](05-analytics-integration.md#38-analytics-integration)
- [39. Feedback Loop](05-analytics-integration.md#39-feedback-loop)
- [40. Daily Planning](05-analytics-integration.md#40-daily-planning)
- [41. Weekly Planning](05-analytics-integration.md#41-weekly-planning)
- [42. Main Schedule UI](05-analytics-integration.md#42-main-schedule-ui)
- [43. Weekly UI](05-analytics-integration.md#43-weekly-ui)
- [44. Empty State](05-analytics-integration.md#44-empty-state)
- [45. Schedule Generation State](05-analytics-integration.md#45-schedule-generation-state)
- [46. User Override Principle](05-analytics-integration.md#46-user-override-principle)
- [47. MVP Scope](05-analytics-integration.md#47-mvp-scope)
- [48. Phase 2](05-analytics-integration.md#48-phase-2)

### [Part 6 — 49. Phase 3](06-phase-3.md)

- [49. Phase 3](06-phase-3.md#49-phase-3)
- [50. Core Product Principle](06-phase-3.md#50-core-product-principle)
- [51. Final Vision](06-phase-3.md#51-final-vision)
