> [AIVO — AI Coach Feature Design](README.md) · Part 5 of 7 · [← Previous](04-body-state-engine.md) · [Next →](06-workout-completion-flow.md)

# 36. Recommendation Guardrails

Deterministic rules must filter unsafe or unsuitable choices before AI generation.

Example:

```text
If lower-body recovery is low:

Do not recommend:
Heavy squat session

Eligible options:
Upper body
Mobility
Walking
Rest
```

AI should choose and explain from eligible options.

Correct:

```text
Rule engine defines safe candidates
        ↓
AI chooses and personalizes
```

Incorrect:

```text
AI generates unrestricted exercise plan
```

---

# 37. Post-Workout Meal Recommendation

Meal recommendations should use:

```text
Workout type

Workout duration

Training load

User goal

Daily calories consumed

Remaining calories

Protein consumed

Remaining protein

Dietary restrictions

Budget

Available preparation time

Food preferences
```

Example context:

```json
{
  "goal": "fat_loss",
  "workout": {
    "type": "strength",
    "durationMinutes": 45,
    "sessionLoad": 315
  },
  "nutrition": {
    "remainingCalories": 620,
    "remainingProteinGrams": 42
  },
  "preferences": {
    "foodStyle": "Vietnamese",
    "budgetVnd": 100000,
    "maxPreparationMinutes": 20
  }
}
```

Possible response:

```text
You completed a moderate-to-high load
strength session.

You still need approximately 42 g protein
and have about 620 kcal remaining.

Recommended meal:

Grilled chicken rice bowl

Estimated:
500–600 kcal
40–48 g protein

Estimated cost:
70k–100k VND
```

Nutrition values must be labeled as estimates unless sourced from verified product data.

---

# 38. Next Exercise Recommendation

Exercise recommendation flow:

```text
Body State
+
Recent Muscle Load
+
User Goal
+
Available Time
+
Available Equipment
+
Training Plan
        ↓
Eligibility Filter
        ↓
Candidate Exercises
        ↓
AI Personalization
        ↓
Recommended Workout
```

Example:

```text
State:

Lower body:
Recovery recommended

Upper body:
Ready

Available time:
30 minutes

Equipment:
Dumbbells
```

Recommendation:

```text
30-minute upper-body dumbbell workout
```

AI may explain why, but the eligible candidate list comes from deterministic application logic.

---

# 39. AI Responsibilities

Cloudflare Workers AI may be used to:

- Explain body-state calculations
- Summarize workout performance
- Personalize eligible recommendations
- Generate meal suggestions
- Generate exercise plans from safe candidates
- Identify long-term patterns
- Generate weekly reviews
- Convert structured metrics into natural language

AI must NOT:

- Process every camera frame
- Count repetitions
- Replace the exercise state machine
- Directly calculate joint angles
- Override safety rules
- Invent missing body measurements
- Diagnose medical conditions
- Modify user data without confirmation

---

# 40. Post-Workout AI Context

AI should receive compact structured context.

Example:

```json
{
  "userGoal": "fat_loss",
  "session": {
    "durationMinutes": 42,
    "exerciseCount": 5,
    "sessionLoad": 294,
    "completionRate": 0.92
  },
  "movement": {
    "validRepRate": 0.89,
    "commonIssues": [
      {
        "ruleId": "squat_insufficient_depth",
        "count": 3
      }
    ]
  },
  "bodyState": {
    "readiness": "moderate_recovery_needed",
    "highLoadMuscleGroups": ["quadriceps", "glutes"],
    "confidence": 0.78
  },
  "nutrition": {
    "remainingCalories": 620,
    "remainingProteinGrams": 42
  }
}
```

Do not send video or full landmark histories to the language model by default.

---

# 41. Post-Workout Response

Example:

```json
{
  "summary": "You completed 92% of the workout.",
  "bodyState": {
    "state": "moderate_recovery_needed",
    "message": "Your lower body received a high training load."
  },
  "recommendations": [
    {
      "type": "meal",
      "title": "High-protein Vietnamese dinner",
      "reason": "You still need approximately 42 g protein."
    },
    {
      "type": "exercise",
      "title": "Upper-body recovery workout",
      "reason": "Your lower body should recover before another heavy session."
    }
  ]
}
```

---

# 42. Privacy

Workout camera processing must be privacy-first.

Default behavior:

```text
Camera frames:
Processed locally

Video:
Not stored

Video:
Not uploaded

Pose landmarks:
Temporary local processing

Derived workout metrics:
Uploaded after completion
```

UI disclosure:

```text
Your workout video is processed on your
device and is not uploaded by default.
```

If future video analysis is introduced:

- Require explicit consent
- Explain storage duration
- Explain who can access the video
- Allow deletion
- Encrypt upload and storage
- Do not silently enable recording

---

# 43. Mobile Technical Boundary

Mobile realtime tracking should be isolated behind an interface.

```ts
interface PoseTrackingEngine {
  start(config: TrackingConfig): Promise<void>;
  stop(): Promise<void>;
  subscribe(listener: (result: TrackingResult) => void): () => void;
}
```

This prevents UI code from directly depending on MediaPipe implementation details.

---

# 44. Exercise Configuration

Each supported exercise should be data-driven.

```ts
type ExerciseTrackingConfig = {
  exerciseId: string;
  preferredCameraView: CameraView;
  requiredLandmarks: number[];
  phases: PhaseDefinition[];
  repCompletionRule: RepCompletionRule;
  formRules: FormRule[];
  feedbackMessages: Record<string, string>;
};
```

This allows AIVO to add exercises without rewriting the complete tracking engine.

---

# 45. MVP Supported Exercises

Start with a narrow, well-tested exercise set.

Recommended MVP:

```text
Squat

Push-up

Bicep curl

Lunge

Shoulder press

Plank
```

Do not advertise tracking for unsupported movements.

Each exercise requires:

- Camera-position guide
- Required landmarks
- State machine
- Rep formula
- Form rules
- TTS messages
- Test fixtures
- Calibration
- Device testing

---

# 46. Exercises Requiring Additional Caution

Some exercises are difficult to evaluate using a single phone camera.

Examples:

```text
Deadlift

Olympic lifts

Fast rotational exercises

Complex multi-plane movements

Exercises with body occlusion

Exercises using large gym equipment
```

AIVO should not claim professional-grade biomechanical accuracy for these exercises without proper validation.

---

# 47. Realtime Session UI

Example:

```text
┌─────────────────────────────────────┐
│ Squat                               │
│                                     │
│              CAMERA                 │
│                                     │
│             Pose Overlay            │
│                                     │
├─────────────────────────────────────┤
│ Reps                                │
│ 8 / 12                              │
│                                     │
│ Current phase                       │
│ Descending                          │
│                                     │
│ Latest feedback                     │
│ Push your knees slightly outward    │
│                                     │
│ [ Pause ]              [ End Set ]  │
└─────────────────────────────────────┘
```

Overlay colors:

```text
Neutral:
Tracking normally

Warning:
Form issue detected

Success:
Valid rep completed

Low confidence:
Camera position needs adjustment
```

Colors must not be the only feedback mechanism.

---

[AIVO — AI Coach Feature Design](README.md) · Part 5 of 7 · [← Previous](04-body-state-engine.md) · [Next →](06-workout-completion-flow.md)
