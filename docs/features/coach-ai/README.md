# AIVO — AI Coach Feature Design

> Status: Implemented (Phase 1 / MVP)
> Feature: AI Coach + Offline Workout Tracking
> Platforms: Expo Mobile + Next.js Web
> Backend: Hono on Cloudflare Workers
> Realtime Pose Detection: MediaPipe
> Realtime Correction: Local Formula and Rule Engine
> Voice Feedback: On-device Text-to-Speech
> AI: Cloudflare Workers AI
> Storage: Cloudflare D1
> Implementation notes: [`docs/features/coach-ai/implementation.md`](implementation.md)

## Contents

This document is split into 7 parts. Every section links to its place.

### [Part 1 — 1. Overview](01-overview.md)

- [1. Overview](01-overview.md#1-overview)
- [2. Core Architecture Principle](01-overview.md#2-core-architecture-principle)
- [3. Why AI Is Not Used in the Realtime Loop](01-overview.md#3-why-ai-is-not-used-in-the-realtime-loop)
- [4. Realtime Coach Pipeline](01-overview.md#4-realtime-coach-pipeline)
- [5. MediaPipe Pose Detection](01-overview.md#5-mediapipe-pose-detection)
- [6. Landmark Quality Gate](01-overview.md#6-landmark-quality-gate)
- [7. Camera Position](01-overview.md#7-camera-position)
- [8. Local Exercise Recognition](01-overview.md#8-local-exercise-recognition)
- [9. Joint Angle Calculation](01-overview.md#9-joint-angle-calculation)

### [Part 2 — 10. Pose Smoothing](02-pose-smoothing.md)

- [10. Pose Smoothing](02-pose-smoothing.md#10-pose-smoothing)
- [11. Exercise State Machine](02-pose-smoothing.md#11-exercise-state-machine)
- [12. Squat Rep Detection Example](02-pose-smoothing.md#12-squat-rep-detection-example)
- [13. Formula-Based Form Detection](02-pose-smoothing.md#13-formula-based-form-detection)
- [14. Realtime Form Rule Example](02-pose-smoothing.md#14-realtime-form-rule-example)
- [15. Movement Tempo](02-pose-smoothing.md#15-movement-tempo)
- [16. Realtime TTS Feedback](02-pose-smoothing.md#16-realtime-tts-feedback)
- [17. TTS Feedback Prioritization](02-pose-smoothing.md#17-tts-feedback-prioritization)
- [18. Feedback Stability](02-pose-smoothing.md#18-feedback-stability)

### [Part 3 — 19. TTS Cooldown](03-tts-cooldown.md)

- [19. TTS Cooldown](03-tts-cooldown.md#19-tts-cooldown)
- [20. Voice Preferences](03-tts-cooldown.md#20-voice-preferences)
- [21. Offline Operation](03-tts-cooldown.md#21-offline-operation)
- [22. Local Workout Session](03-tts-cooldown.md#22-local-workout-session)
- [23. Raw Rep Data](03-tts-cooldown.md#23-raw-rep-data)
- [24. Upload Strategy](03-tts-cooldown.md#24-upload-strategy)
- [25. Raw Data and Derived Data](03-tts-cooldown.md#25-raw-data-and-derived-data)
- [26. Post-Workout Sync API](03-tts-cooldown.md#26-post-workout-sync-api)
- [27. Post-Workout Processing Flow](03-tts-cooldown.md#27-post-workout-processing-flow)

### [Part 4 — 28. Body State Engine](04-body-state-engine.md)

- [28. Body State Engine](04-body-state-engine.md#28-body-state-engine)
- [29. Deterministic Body State First](04-body-state-engine.md#29-deterministic-body-state-first)
- [30. Session Load Calculation](04-body-state-engine.md#30-session-load-calculation)
- [31. Muscle Group Load](04-body-state-engine.md#31-muscle-group-load)
- [32. Recovery State](04-body-state-engine.md#32-recovery-state)
- [33. Readiness Categories](04-body-state-engine.md#33-readiness-categories)
- [34. Movement Quality Score](04-body-state-engine.md#34-movement-quality-score)
- [35. Recommendation Engine](04-body-state-engine.md#35-recommendation-engine)

### [Part 5 — 36. Recommendation Guardrails](05-recommendation-guardrails.md)

- [36. Recommendation Guardrails](05-recommendation-guardrails.md#36-recommendation-guardrails)
- [37. Post-Workout Meal Recommendation](05-recommendation-guardrails.md#37-post-workout-meal-recommendation)
- [38. Next Exercise Recommendation](05-recommendation-guardrails.md#38-next-exercise-recommendation)
- [39. AI Responsibilities](05-recommendation-guardrails.md#39-ai-responsibilities)
- [40. Post-Workout AI Context](05-recommendation-guardrails.md#40-post-workout-ai-context)
- [41. Post-Workout Response](05-recommendation-guardrails.md#41-post-workout-response)
- [42. Privacy](05-recommendation-guardrails.md#42-privacy)
- [43. Mobile Technical Boundary](05-recommendation-guardrails.md#43-mobile-technical-boundary)
- [44. Exercise Configuration](05-recommendation-guardrails.md#44-exercise-configuration)
- [45. MVP Supported Exercises](05-recommendation-guardrails.md#45-mvp-supported-exercises)
- [46. Exercises Requiring Additional Caution](05-recommendation-guardrails.md#46-exercises-requiring-additional-caution)
- [47. Realtime Session UI](05-recommendation-guardrails.md#47-realtime-session-ui)

### [Part 6 — 48. Workout Completion Flow](06-workout-completion-flow.md)

- [48. Workout Completion Flow](06-workout-completion-flow.md#48-workout-completion-flow)
- [49. Local Summary](06-workout-completion-flow.md#49-local-summary)
- [50. Server Summary](06-workout-completion-flow.md#50-server-summary)
- [51. Failure Handling](06-workout-completion-flow.md#51-failure-handling)
- [52. Testing](06-workout-completion-flow.md#52-testing)
- [53. Pose Test Fixtures](06-workout-completion-flow.md#53-pose-test-fixtures)
- [54. Device Performance Testing](06-workout-completion-flow.md#54-device-performance-testing)
- [55. Calibration](06-workout-completion-flow.md#55-calibration)
- [56. Data Integrity](06-workout-completion-flow.md#56-data-integrity)
- [57. Updated Architecture](06-workout-completion-flow.md#57-updated-architecture)
- [58. Updated Engineering Rules](06-workout-completion-flow.md#58-updated-engineering-rules)
- [59. Updated Definition of Done](06-workout-completion-flow.md#59-updated-definition-of-done)

### [Part 7 — 60. Final Architecture Rule](07-final-architecture-rule.md)

- [60. Final Architecture Rule](07-final-architecture-rule.md#60-final-architecture-rule)
- [61. Implementation Notes](07-final-architecture-rule.md#61-implementation-notes)
