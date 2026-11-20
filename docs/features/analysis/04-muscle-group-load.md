> [AIVO — Analysis & Insights Feature Design](README.md) · Part 4 of 11 · [← Previous](03-workout-frequency.md) · [Next →](05-data-completeness.md)

# 34. Muscle Group Load

Every exercise can provide muscle contribution weights.

Example:

```json
{
  "exerciseId": "squat",
  "muscles": {
    "quadriceps": 1.0,
    "glutes": 0.9,
    "hamstrings": 0.5,
    "core": 0.4
  }
}
```

Formula:

```text
Muscle Load =

Exercise Session Load
×
Muscle Contribution
```

This generates an estimated coaching metric.

---

# 35. Muscle Load UI

MVP should use horizontal load bars.

Example:

```text
MUSCLE LOAD

Quadriceps
█████████░ HIGH

Glutes
████████░░ HIGH

Hamstrings
█████░░░░░ MODERATE

Core
████░░░░░░ MODERATE

Chest
██░░░░░░░░ LOW
```

Later versions may include an anatomical body map.

---

# 36. Recovery Analytics

Recovery may consider:

```text
Recent training load

Muscle-group load

Time since last training

Nutrition adherence

Protein intake

Sleep when available

User-reported soreness

User-reported energy
```

The result is a coaching estimate.

It is NOT a medical assessment.

---

# 37. Recovery State

Use understandable states:

```ts
type RecoveryState =
  | "ready"
  | "mostly_ready"
  | "moderate_recovery_needed"
  | "recovery_recommended"
  | "insufficient_data";
```

Example:

```text
LOWER BODY

Moderate Recovery Needed

Reasons:

High quadriceps load yesterday

High glute load yesterday

Protein target missed
```

---

# 38. Muscle Recovery

Recovery can be calculated per muscle group.

Conceptual output:

```ts
type MuscleRecoveryState = {
  muscleGroup: string;

  state: RecoveryState;

  recentLoad: number;

  hoursSinceLastLoad: number;

  confidence: MetricConfidence;
};
```

Example:

```text
Quadriceps

Recent Load:
High

Last trained:
18h ago

Recovery:
Moderate Recovery Needed
```

---

# 39. Recovery Visualization

Prefer a state timeline.

```text
MON    READY

TUE    READY

WED    MODERATE

THU    RECOVERY

FRI    MOSTLY READY

SAT    READY
```

If a numeric internal score exists:

```text
Recovery Estimate:
68 / 100

Confidence:
Medium
```

Do not show fake precision without supporting data.

---

# 40. Activity Analytics

Possible metrics:

```text
Steps

Active minutes

Walking distance

Exercise minutes

Activity streak
```

Potential future providers:

```text
Apple Health

Health Connect

Wearables
```

Analysis should only consume normalized internal metrics.

---

# 41. Steps Chart

Use:

```text
Bar Chart
+
Target Line
```

Example:

```text
10000 ┼──────── TARGET ────────

 8000 ┤      █       █

 6000 ┤ █    █   █   █

 4000 ┤ █ █  █   █   █

      └────────────────────

       M T W T F S S
```

---

# 42. Trend Engine

Trend logic should be generic.

```ts
type TrendDirection = "up" | "down" | "stable" | "insufficient_data";
```

Result:

```ts
type TrendResult = {
  direction: TrendDirection;

  absoluteChange?: number;

  percentageChange?: number;

  currentAverage?: number;

  previousAverage?: number;

  sampleCount: number;

  confidence: MetricConfidence;
};
```

---

# 43. Period Comparison

Support:

```text
This week
vs
Last week
```

```text
Last 30 days
vs
Previous 30 days
```

```text
This month
vs
Previous month
```

Always compare equivalent periods.

---

# 44. Percentage Change

Formula:

```text
Percentage Change =

(Current - Previous)
/
|Previous|

× 100
```

Special handling is required when:

```text
Previous = 0
```

Example:

```text
Previous workouts:
0

Current:
3
```

Display:

```text
+3 workouts
```

Do NOT display:

```text
+Infinity%
```

---

# 45. Trend Stability

Tiny fluctuations should not automatically become trends.

Each metric should have:

```text
minimumMeaningfulChange
```

Conceptual config:

```ts
type TrendConfig = {
  metricId: string;

  minimumSamples: number;

  minimumAbsoluteChange?: number;

  minimumPercentageChange?: number;
};
```

Example:

```text
Weight:
Need sufficient measurements + meaningful change.

Calories:
Do not warn from tiny day-to-day variation.

Workout Sessions:
A difference of one session may be meaningful.
```

---

# 46. Missing Data

Missing data must remain missing.

Incorrect:

```text
No meals logged

Calories = 0
```

Correct:

```text
No meals logged

Nutrition data:
Insufficient
```

Metric response should support:

```text
value

sampleCount

dataCompleteness

confidence
```

---

[AIVO — Analysis & Insights Feature Design](README.md) · Part 4 of 11 · [← Previous](03-workout-frequency.md) · [Next →](05-data-completeness.md)
