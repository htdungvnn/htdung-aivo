> [AIVO — AI Coach Feature Design](README.md) · Part 6 of 7 · [← Previous](05-recommendation-guardrails.md) · [Next →](07-final-architecture-rule.md)

# 48. Workout Completion Flow

```text
User completes last set
        ↓
Local session finalized
        ↓
Session summary displayed immediately
        ↓
Session marked pending sync
        ↓
Upload to server
        ↓
Server calculates body state
        ↓
AI generates personalized recommendation
        ↓
Post-workout Coach screen updates
```

The user should see the local session summary even if server processing fails.

---

# 49. Local Summary

Available immediately:

```text
Workout duration

Exercises completed

Sets completed

Reps detected

Valid repetitions

Average rep duration

Basic form issues

Workout completion rate
```

No AI is required.

---

# 50. Server Summary

Available after synchronization:

```text
Body-state estimate

Training-load analysis

Muscle-group recovery state

Progress comparison

Next workout recommendation

Meal recommendation

Recovery recommendation
```

AI may provide natural-language explanations after deterministic calculations are complete.

---

# 51. Failure Handling

## Pose Detection Unavailable

```text
Camera tracking is unavailable.

You can continue the workout using
manual rep tracking.
```

## Low Landmark Confidence

```text
Move farther from the camera.

Make sure your full body is visible.
```

## TTS Unavailable

Fallback to:

```text
Visual correction

Haptic feedback

Short correction text
```

## Server Sync Failed

```text
Your workout is saved on this device.

AIVO will sync it automatically when
the connection is restored.
```

## AI Analysis Failed

Show deterministic summary:

```text
Workout completed:
42 minutes

Valid repetitions:
89%

Lower-body load:
High

AI recommendations are temporarily unavailable.
```

---

# 52. Testing

Realtime tracking tests must include:

```text
Joint-angle unit tests

State-machine transition tests

Rep-count tests

Noise and jitter tests

Landmark-confidence tests

Rule-duration tests

TTS cooldown tests

Offline session tests

Session synchronization tests

Duplicate upload tests
```

---

# 53. Pose Test Fixtures

Store anonymized numeric landmark fixtures.

Example cases:

```text
Valid squat

Shallow squat

Fast squat

Knee alignment issue

Partial body visibility

User leaving camera frame

False movement before first rep

Paused movement at the bottom

Repeated noisy threshold crossing
```

Tests should replay landmark sequences through the tracking engine.

The expected output should include:

```text
Rep count

Valid rep count

Phase transitions

Detected form issues

TTS events
```

---

# 54. Device Performance Testing

Test at minimum across:

```text
Older supported iPhone

Current iPhone

Low/mid-range Android

High-end Android
```

Measure:

```text
Pose inference FPS

Dropped frames

CPU usage

Memory usage

Battery usage

Device temperature

TTS delay

Rep-count accuracy
```

Provide lower-quality processing modes for weaker devices.

Example:

```text
High Performance:
30 FPS target

Balanced:
15–20 FPS target

Battery Saver:
10–15 FPS target
```

---

# 55. Calibration

Exercise formula thresholds should not be hardcoded throughout the codebase.

Use versioned configurations.

Example:

```json
{
  "version": "squat-v1",
  "exerciseId": "squat",
  "thresholds": {
    "standingKneeAngleMin": 160,
    "bottomKneeAngleMax": 100,
    "minimumRepDurationMs": 1000,
    "minimumVisibility": 0.6
  }
}
```

This allows AIVO to improve tracking without redesigning application logic.

Configuration updates may be downloaded from the server and cached locally.

The active workout still executes offline.

---

# 56. Data Integrity

The server should not blindly trust client metrics.

Validate:

```text
Session duration is reasonable

Rep counts are within reasonable boundaries

Dates are valid

Exercise identifiers exist

Set numbers are valid

Angles are within valid ranges

Confidence is between 0 and 1

Session ID belongs to the authenticated user
```

Client-calculated metrics are useful for coaching but must not be treated as medical-grade measurements.

---

# 57. Updated Architecture

```text
┌───────────────────────────────────────────┐
│                 MOBILE APP                │
│                                           │
│ Camera                                    │
│   ↓                                       │
│ MediaPipe                                 │
│   ↓                                       │
│ Pose Landmarks                            │
│   ↓                                       │
│ Local Formula Engine                      │
│   ↓                                       │
│ Exercise State Machine                    │
│   ↓                                       │
│ Rep Counter + Form Rules                  │
│   ↓                                       │
│ TTS / Visual / Haptic Feedback            │
│   ↓                                       │
│ Local Session Store                       │
└────────────────────┬──────────────────────┘
                     │
                     │ After workout
                     ▼
┌───────────────────────────────────────────┐
│              CLOUDFLARE BACKEND           │
│                                           │
│ Hono API                                  │
│   ↓                                       │
│ Session Validation                        │
│   ↓                                       │
│ D1 / R2                                   │
│   ↓                                       │
│ Body State Engine                         │
│   ↓                                       │
│ Recommendation Rules                      │
│   ↓                                       │
│ Cloudflare Workers AI                     │
│   ↓                                       │
│ Meal / Exercise / Recovery Recommendations│
└───────────────────────────────────────────┘
```

---

# 58. Updated Engineering Rules

Implementation MUST follow these rules:

1. MediaPipe pose detection runs locally.
2. Active workout tracking must work offline.
3. Rep detection must use deterministic state machines.
4. Joint angles must be calculated locally.
5. Form issues must be detected using formulas and rules.
6. TTS only communicates corrections.
7. TTS must not depend on server AI.
8. TTS messages should be short and locally available.
9. Camera frames must not be uploaded by default.
10. Video must not be stored by default.
11. Do not stream pose data to the server during every frame.
12. Save the session locally during the workout.
13. Upload derived rep and session metrics after the workout.
14. Make session upload idempotent.
15. Calculate body state using deterministic logic first.
16. Use AI to explain, personalize, and recommend.
17. AI must never override exercise safety rules.
18. Use rule-based eligibility before AI recommends exercises.
19. Use Nutrition state before recommending meals.
20. Show estimates and confidence honestly.
21. Do not present Body State as a medical diagnosis.
22. Provide manual tracking when pose detection is unavailable.
23. Support offline synchronization.
24. Make exercise thresholds configurable.
25. Test pose formulas using replayable landmark fixtures.

---

# 59. Updated Definition of Done

## Realtime Tracking

- [x] Camera permission flow is implemented.
- [x] Camera-position guidance is implemented.
- [x] MediaPipe runs locally.
- [x] Pose landmarks are processed locally.
- [x] Low-confidence poses are rejected.
- [x] Supported exercises use explicit state machines.
- [x] Repetitions are counted locally.
- [x] Form issues are detected using formulas.
- [x] Movement tempo is calculated locally.
- [x] Range of motion is calculated locally.
- [x] TTS feedback works without internet.
- [x] TTS cooldown prevents repeated feedback.
- [x] Visual correction is available.
- [x] Haptic fallback is available where supported.
- [x] Active workout works without a network connection.

## Session Data

- [x] Session is saved locally.
- [x] Rep-level derived data is stored.
- [x] Session-level summary is generated locally.
- [x] Completed offline sessions are marked pending sync.
- [x] Session upload is idempotent.
- [x] Duplicate sessions are not created.
- [x] Raw video is not uploaded by default.
- [x] Raw video is not stored by default.

## Server Processing

- [x] Session schema is validated.
- [x] Session is linked to the authenticated user.
- [x] Training load is calculated.
- [x] Muscle-group load is calculated.
- [x] Movement quality is calculated.
- [x] Recovery state is calculated.
- [x] Body state includes a confidence level.
- [x] Missing context is exposed.
- [x] Deterministic recommendations are filtered before AI.

## AI Recommendations

- [x] AI receives structured post-workout context.
- [x] AI does not receive camera frames by default.
- [x] AI summarizes workout performance.
- [x] AI explains body state.
- [x] AI recommends eligible next exercises.
- [ ] AI recommends meals using Nutrition context.
- [x] Recommendations include reasons.
- [ ] Estimated nutrition values are labeled.
- [ ] User confirmation is required before applying plans.
- [x] Deterministic fallback works when AI is unavailable.

---

[AIVO — AI Coach Feature Design](README.md) · Part 6 of 7 · [← Previous](05-recommendation-guardrails.md) · [Next →](07-final-architecture-rule.md)
