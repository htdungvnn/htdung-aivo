> [AIVO — AI Coach Feature Design](README.md) · Part 4 of 7 · [← Previous](03-tts-cooldown.md) · [Next →](05-recommendation-guardrails.md)

# 28. Body State Engine

The Body State Engine calculates the user's current fitness and recovery state.

It must be treated as:

```text
A fitness readiness estimate
```

It must NOT be presented as:

```text
A medical diagnosis
```

Possible state dimensions:

```text
Workout load

Muscle-group load

Recovery estimate

Fatigue estimate

Workout consistency

Movement quality

Nutrition readiness

Hydration status if user provides data

Sleep readiness if sleep data exists

Goal progress
```

Conceptual output:

```ts
type BodyState = {
  calculatedAt: string;

  readinessScore?: number;
  fatigueScore?: number;
  recoveryScore?: number;
  movementQualityScore?: number;

  muscleGroups: MuscleGroupState[];

  nutrition: {
    calorieState?: string;
    proteinState?: string;
    hydrationState?: string;
  };

  confidence: number;
  missingInputs: string[];
};
```

---

# 29. Deterministic Body State First

The server should calculate body state before invoking AI.

Conceptual flow:

```text
Workout metrics
+
Recent training history
+
Sleep data if available
+
Nutrition data
+
User feedback
+
Goal
        ↓
Deterministic State Calculation
        ↓
Structured BodyState
        ↓
AI Explanation and Recommendation
```

AI must not calculate body state directly from unstructured raw data.

Instead, AI receives:

```json
{
  "recoveryScore": 62,
  "fatigueScore": 68,
  "movementQualityScore": 81,
  "highLoadMuscleGroups": ["quadriceps", "glutes"],
  "proteinRemainingGrams": 38,
  "caloriesRemaining": 620
}
```

Then AI explains the state and recommends the next action.

---

# 30. Session Load Calculation

MVP can use a simple session load formula.

If the user provides perceived exertion:

```text
Session Load =
Session Duration in Minutes
×
Session RPE
```

Example:

```text
Duration:
40 minutes

Session RPE:
7 / 10

Session Load:
40 × 7 = 280 arbitrary units
```

Conceptual function:

```ts
function calculateSessionLoad(
  durationMinutes: number,
  sessionRpe: number,
): number {
  return durationMinutes * sessionRpe;
}
```

If RPE is unavailable, AIVO may calculate an internal estimated load from:

```text
Exercise type

Sets

Valid repetitions

Tempo

External weight if known

Workout duration

Rest durations
```

Estimated load must be labeled as an estimate.

---

# 31. Muscle Group Load

Each exercise should define muscle contributions.

Example:

```json
{
  "exerciseId": "squat",
  "muscleContributions": {
    "quadriceps": 1.0,
    "glutes": 0.9,
    "hamstrings": 0.5,
    "core": 0.4
  }
}
```

Conceptual calculation:

```text
Muscle Load =
Exercise Load
×
Muscle Contribution
```

Example:

```text
Squat exercise load:
100

Quadriceps contribution:
1.0

Quadriceps load:
100
```

```text
Glute contribution:
0.9

Glute load:
90
```

This provides an estimate, not a direct physiological measurement.

---

# 32. Recovery State

Recovery estimates may use:

```text
Recent muscle-group load

Hours since last session

Workout duration

Session RPE

Sleep duration if available

User-reported soreness

User-reported energy

Nutrition adherence

Protein intake
```

Conceptual approach:

```text
Base Recovery
-
Recent Training Load Penalty
-
Reported Soreness Penalty
-
Low Sleep Penalty
-
Low Nutrition Penalty
=
Recovery Estimate
```

All weights and thresholds should be configurable and validated with testing.

Do not present a recovery score with false precision.

UI example:

```text
Recovery estimate:
Moderate

Confidence:
Medium

Main factors:

- Heavy lower-body workout yesterday
- 6 hours of sleep
- Protein target not reached
```

---

# 33. Readiness Categories

Prefer understandable states over unexplained numeric scores.

Possible categories:

```text
Ready

Mostly Ready

Moderate Recovery Needed

Recovery Recommended

Insufficient Data
```

The numeric score may exist internally, but users should receive an explanation.

Example:

```text
Today's state:

Moderate Recovery Needed

Reason:

Your quadriceps and glutes received high
training load during the previous session.

Recommended:

Upper-body workout or light walking.
```

---

# 34. Movement Quality Score

Movement quality is calculated from deterministic metrics.

Possible inputs:

```text
Valid rep percentage

Range-of-motion consistency

Tempo consistency

Form issue frequency

Left/right symmetry when supported

Pose confidence
```

Conceptual formula:

```text
Movement Quality =
Valid Rep Score
+
ROM Consistency Score
+
Tempo Consistency Score
-
Form Issue Penalty
```

Example weighted configuration:

```json
{
  "validRepWeight": 0.4,
  "romConsistencyWeight": 0.25,
  "tempoConsistencyWeight": 0.2,
  "formIssueWeight": 0.15
}
```

Weights must remain configurable.

Do not use movement quality as a medical assessment.

---

# 35. Recommendation Engine

After body state calculation, AIVO can generate:

```text
Next exercise recommendation

Recovery recommendation

Meal recommendation

Protein recommendation

Calorie recommendation

Workout intensity adjustment

Mobility recommendation

Rest recommendation
```

The engine should combine:

```text
Deterministic Eligibility Rules
+
User Goal
+
Body State
+
Nutrition State
+
Recent Workout History
+
User Preferences
+
AI Personalization
```

---

[AIVO — AI Coach Feature Design](README.md) · Part 4 of 7 · [← Previous](03-tts-cooldown.md) · [Next →](05-recommendation-guardrails.md)
