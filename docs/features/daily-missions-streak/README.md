# AIVO Daily Missions & Streak

> Status: Implemented (Phase 1 / MVP)
> Implementation notes: [`docs/features/daily-missions-streak/implementation.md`](implementation.md)

## 1. Overview

Daily Missions & Streak turns healthy behaviors into small daily objectives.

Instead of requiring users to complete an entire workout every day, AIVO creates
a personalized set of achievable daily missions based on:

- User goals
- Workout plan
- Nutrition plan
- Recovery state
- Recent activity
- Current streak
- Available time
- AI Coach recommendations

Core loop:

Daily Missions
↓
Take Action
↓
Mission Progress
↓
Daily Goal Complete
↓
🔥 Streak
↓
Reward / Progress
↓
Next Day

## Contents

This document is split into 3 parts. Every section links to its place.

### [Part 1 — 2. Product Goals](01-product-goals.md)

- [2. Product Goals](01-product-goals.md#2-product-goals)
- [3. Home Widget](01-product-goals.md#3-home-widget)
- [4. Daily Mission Types](01-product-goals.md#4-daily-mission-types)
- [5. Mission Difficulty](01-product-goals.md#5-mission-difficulty)
- [6. Daily Goal](01-product-goals.md#6-daily-goal)
- [7. Streak System](01-product-goals.md#7-streak-system)
- [8. Streak Calendar](01-product-goals.md#8-streak-calendar)
- [9. Streak Freeze](01-product-goals.md#9-streak-freeze)
- [10. Recovery Protection](01-product-goals.md#10-recovery-protection)
- [11. Perfect Day](01-product-goals.md#11-perfect-day)
- [12. Weekly Missions](01-product-goals.md#12-weekly-missions)
- [13. Challenge Missions](01-product-goals.md#13-challenge-missions)
- [14. Milestones](01-product-goals.md#14-milestones)
- [15. Personal Best](01-product-goals.md#15-personal-best)

### [Part 2 — 16. XP System](02-xp-system.md)

- [16. XP System](02-xp-system.md#16-xp-system)
- [17. Levels](02-xp-system.md#17-levels)
- [18. Achievements](02-xp-system.md#18-achievements)
- [19. AI Mission Generation](02-xp-system.md#19-ai-mission-generation)
- [20. Automatic Mission Completion](02-xp-system.md#20-automatic-mission-completion)
- [21. Mission Data Model](02-xp-system.md#21-mission-data-model)
- [22. Daily Progress](02-xp-system.md#22-daily-progress)
- [23. Streak Data](02-xp-system.md#23-streak-data)
- [24. Core Streak Logic](02-xp-system.md#24-core-streak-logic)
- [25. Mission Personalization](02-xp-system.md#25-mission-personalization)
- [26. Adaptive Difficulty](02-xp-system.md#26-adaptive-difficulty)
- [27. Notifications](02-xp-system.md#27-notifications)
- [28. UX Principles](02-xp-system.md#28-ux-principles)
- [29. Dashboard Integration](02-xp-system.md#29-dashboard-integration)
- [30. AI Coach Integration](02-xp-system.md#30-ai-coach-integration)

### [Part 3 — 31. MVP](03-mvp.md)

- [31. MVP](03-mvp.md#31-mvp)
- [32. Success Metrics](03-mvp.md#32-success-metrics)
- [33. Core AIVO Loop](03-mvp.md#33-core-aivo-loop)
