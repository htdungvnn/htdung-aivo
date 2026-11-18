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
> Implementation notes: [`docs/features/coach-ai-implementation.md`](./coach-ai-implementation.md)

---

# 1. Overview

AIVO AI Coach is the personalized intelligence and exercise-tracking layer of AIVO.

The Coach has two explicitly separated responsibilities:

## Realtime Workout Coach

Runs locally on the user's device.

Responsibilities:

- Detect the user's body pose from the camera
- Track exercise movement
- Recognize exercise phases
- Count repetitions
- Measure range of motion
- Measure movement tempo
- Detect basic form issues
- Provide realtime voice correction
- Operate without waiting for the server
- Continue operating when the network is unavailable

The realtime workout loop must use:

```text
MediaPipe
+
Local Pose Processing
+
Formula-Based Exercise Analysis
+
Deterministic Rule Engine
+
On-Device Text-to-Speech
```

The realtime loop must NOT depend on an LLM.

---

## Post-Workout AI Coach

Runs through the AIVO server after the session.

Responsibilities:

- Store workout session data
- Analyze session summaries
- Calculate the user's physical state
- Analyze workout load and recovery signals
- Identify long-term patterns
- Generate recommendations
- Recommend the next exercise
- Recommend recovery
- Recommend meals based on workout and nutrition state
- Adapt future plans

Post-workout analysis may use:

```text
Deterministic calculations
+
Historical user context
+
Cloudflare Workers AI
```

---

# 2. Core Architecture Principle

AIVO separates realtime detection from AI reasoning.

```text
REALTIME WORKOUT
DEVICE ONLY

Camera
   ↓
MediaPipe Pose Detection
   ↓
Pose Landmarks
   ↓
Local Feature Extraction
   ↓
Joint Angles and Body Geometry
   ↓
Exercise State Machine
   ↓
Formula-Based Form Analysis
   ↓
Correction Rule Engine
   ↓
Text-to-Speech Feedback
   ↓
Local Workout Session
```

After the workout:

```text
POST-WORKOUT
SERVER

Local Workout Session
   ↓
Session Aggregation
   ↓
Raw and Derived Data Upload
   ↓
Hono API
   ↓
Cloudflare D1 / R2
   ↓
Body State Engine
   ↓
Recommendation Engine
   ↓
Cloudflare Workers AI
   ↓
Meal / Exercise / Recovery Recommendation
```

The LLM must never be required to:

- Detect a repetition
- Calculate a joint angle
- Decide whether one repetition is complete
- Produce frame-by-frame feedback
- Count workout duration
- Determine the current exercise phase
- Correct basic form in realtime

These operations must be deterministic and local.

---

# 3. Why AI Is Not Used in the Realtime Loop

An LLM is unsuitable for frame-by-frame workout tracking because it introduces:

- Network latency
- Variable response times
- Inference cost
- Connectivity dependency
- Non-deterministic output
- Privacy concerns
- Risk of delayed correction
- Risk of incorrect repetition counts

Realtime form correction should generally feel immediate.

Target processing behavior:

```text
Camera input:
24–30 FPS where device performance allows

Pose inference:
Target 15–30 FPS

Form evaluation:
Target 10–20 evaluations/second

Voice correction:
Triggered only after a stable issue is detected

Network dependency:
None during an active workout
```

These are engineering targets and should be adapted to device performance.

---

# 4. Realtime Coach Pipeline

```text
Camera Frame
    ↓
Frame Sampling
    ↓
MediaPipe Pose Landmark Detection
    ↓
Landmark Confidence Filter
    ↓
Pose Normalization
    ↓
Feature Extraction
    ├── Joint Angles
    ├── Relative Distance
    ├── Body Alignment
    ├── Velocity
    ├── Range of Motion
    └── Stability
    ↓
Exercise Classifier
    ↓
Exercise State Machine
    ↓
Rep Counter
    ↓
Form Rule Engine
    ↓
Feedback Prioritizer
    ↓
TTS Queue
    ↓
Speaker / Headphones
```

---

# 5. MediaPipe Pose Detection

MediaPipe provides body landmarks from camera frames.

AIVO should initially use major landmarks required for supported exercises.

Important body points include:

```text
Nose

Left shoulder
Right shoulder

Left elbow
Right elbow

Left wrist
Right wrist

Left hip
Right hip

Left knee
Right knee

Left ankle
Right ankle

Left heel
Right heel

Left foot index
Right foot index
```

Conceptual landmark:

```ts
type PoseLandmark = {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
};
```

Coordinates should be normalized before exercise evaluation.

---

# 6. Landmark Quality Gate

Do not evaluate form when required landmarks are unreliable.

Conceptual rule:

```ts
const canEvaluatePose = requiredLandmarks.every(
  (landmark) => landmark.visibility >= MIN_VISIBILITY,
);
```

Recommended starting threshold:

```text
MIN_VISIBILITY = 0.6
```

This threshold is configurable per exercise and must be calibrated during testing.

If pose quality is insufficient:

```text
Pause rep evaluation
Do not generate form criticism
Show camera-position guidance
```

Example feedback:

```text
Move back so your full body is visible.
```

or:

```text
Position the camera to your side.
```

---

# 7. Camera Position

Each exercise should define its supported camera angle.

Example:

```ts
type CameraView = "front" | "left_side" | "right_side" | "front_diagonal";
```

Exercise configuration:

```json
{
  "exercise": "squat",
  "supportedViews": ["left_side", "right_side", "front_diagonal"],
  "preferredView": "left_side"
}
```

AIVO must guide the user before starting:

```text
Place your phone approximately 2–3 meters away.

Make sure your full body is visible.

For squat tracking, use a side or diagonal view.
```

Do not begin automatic counting until camera validation succeeds.

---

# 8. Local Exercise Recognition

For MVP, exercise selection should be explicit.

Example:

```text
User selects Squat
        ↓
AIVO loads Squat Detection Profile
        ↓
MediaPipe starts
        ↓
Squat-specific formulas are evaluated
```

Do not initially depend on AI to determine which exercise the user is performing.

Future versions may use an offline temporal classifier to identify exercises automatically.

MVP:

```text
Selected exercise
+
Exercise-specific state machine
```

is more reliable than:

```text
Guess exercise from arbitrary camera movement
```

---

# 9. Joint Angle Calculation

Joint angles must be calculated locally.

For three points:

```text
A = first joint
B = center joint
C = third joint
```

Calculate angle ABC:

```ts
function calculateAngle(a: Point, b: Point, c: Point): number {
  const vectorBA = {
    x: a.x - b.x,
    y: a.y - b.y,
  };

  const vectorBC = {
    x: c.x - b.x,
    y: c.y - b.y,
  };

  const dot = vectorBA.x * vectorBC.x + vectorBA.y * vectorBC.y;

  const magnitudeBA = Math.sqrt(vectorBA.x ** 2 + vectorBA.y ** 2);

  const magnitudeBC = Math.sqrt(vectorBC.x ** 2 + vectorBC.y ** 2);

  const denominator = magnitudeBA * magnitudeBC;

  if (denominator === 0) {
    return 0;
  }

  const cosine = Math.max(-1, Math.min(1, dot / denominator));

  return Math.acos(cosine) * (180 / Math.PI);
}
```

Examples:

```text
Squat:
hip-knee-ankle angle

Push-up:
shoulder-elbow-wrist angle

Bicep curl:
shoulder-elbow-wrist angle

Lunge:
hip-knee-ankle angle

Plank:
shoulder-hip-ankle alignment
```

---

# 10. Pose Smoothing

Raw landmarks may contain jitter.

Before form evaluation, apply local smoothing.

Possible MVP approaches:

```text
Moving average

Exponential moving average

One Euro Filter
```

Conceptual exponential smoothing:

```ts
smoothedValue = alpha * currentValue + (1 - alpha) * previousValue;
```

Example starting configuration:

```text
alpha = 0.3
```

The exact value must be calibrated.

Too little smoothing:

```text
Unstable angles
Incorrect rep counts
Excessive feedback
```

Too much smoothing:

```text
Delayed state transition
Delayed correction
Missing fast movements
```

---

# 11. Exercise State Machine

Every supported exercise must have a deterministic state machine.

Example for squat:

```text
STANDING
   ↓
DESCENDING
   ↓
BOTTOM
   ↓
ASCENDING
   ↓
STANDING
   ↓
REP COMPLETE
```

Conceptual types:

```ts
type SquatPhase =
  "not_ready" | "standing" | "descending" | "bottom" | "ascending";
```

A repetition is counted only when the user completes the required sequence.

Incorrect:

```text
Count every time knee angle crosses one threshold
```

Correct:

```text
Confirm phase sequence
+
minimum range of motion
+
movement direction
+
minimum phase duration
```

---

# 12. Squat Rep Detection Example

Example starting rules:

```text
Standing:
knee angle > 160°

Descending:
knee angle decreasing

Bottom:
knee angle < 100°

Ascending:
knee angle increasing

Rep complete:
returns to knee angle > 160°
after reaching valid bottom position
```

Conceptual configuration:

```json
{
  "exercise": "squat",
  "phases": {
    "standing": {
      "minKneeAngle": 160
    },
    "bottom": {
      "maxKneeAngle": 100
    }
  },
  "minimumRepDurationMs": 1000,
  "maximumRepDurationMs": 10000
}
```

These values are initial calibration values, not universal medical or biomechanical standards.

Thresholds must be:

- Configurable
- Tested with different body proportions
- Tested with different camera positions
- Adjustable for exercise variations
- Adjustable for mobility limitations

---

# 13. Formula-Based Form Detection

Form issues should be defined as formulas and deterministic rules.

Example squat rules:

```text
Insufficient depth

Knee valgus

Excessive forward torso lean

Heel lifting

Uneven body alignment

Movement too fast

Incomplete lockout
```

Conceptual rule:

```ts
type FormRule = {
  id: string;
  exerciseId: string;
  phases: string[];
  severity: "info" | "warning" | "stop";
  holdDurationMs: number;
  cooldownMs: number;
  evaluate: (features: PoseFeatures) => FormRuleResult;
};
```

Result:

```ts
type FormRuleResult = {
  violated: boolean;
  confidence: number;
  measuredValue?: number;
  expectedRange?: {
    min?: number;
    max?: number;
  };
};
```

---

# 14. Realtime Form Rule Example

Example:

```ts
const squatDepthRule: FormRule = {
  id: "squat_insufficient_depth",
  exerciseId: "squat",
  phases: ["bottom"],
  severity: "warning",
  holdDurationMs: 300,
  cooldownMs: 5000,

  evaluate(features) {
    const kneeAngle = features.leftKneeAngle;

    return {
      violated: kneeAngle > 110,
      confidence: features.poseConfidence,
      measuredValue: kneeAngle,
      expectedRange: {
        max: 110,
      },
    };
  },
};
```

Possible correction:

```text
Go a little lower.
```

The threshold should be configurable and adapted to the exercise profile.

---

# 15. Movement Tempo

Tempo should be calculated locally from phase timestamps.

Example:

```ts
type RepTempo = {
  eccentricMs: number;
  bottomPauseMs: number;
  concentricMs: number;
  totalMs: number;
};
```

For a squat:

```text
Eccentric:
standing → bottom

Bottom pause:
time at bottom

Concentric:
bottom → standing
```

Example rule:

```text
If eccentric phase < 400 ms for 2 consecutive reps:

"Slow down on the way down."
```

Do not use TTS after a single noisy frame.

---

# 16. Realtime TTS Feedback

Text-to-Speech is the output channel for local realtime correction.

TTS does not detect or calculate form.

Correct architecture:

```text
MediaPipe detects pose
        ↓
Formula engine detects issue
        ↓
Rule engine selects correction
        ↓
TTS speaks correction
```

Incorrect architecture:

```text
TTS detects exercise form
```

TTS responsibilities:

- Speak concise corrections
- Announce completed reps
- Announce set progress
- Announce rest time
- Announce safety guidance
- Work without server AI

Examples:

```text
Keep your back neutral.

Push your knees outward.

Go slightly lower.

Slow down.

One more rep.

Set complete.

Rest for 60 seconds.
```

---

# 17. TTS Feedback Prioritization

Do not speak every detected issue.

Priorities:

```text
1. Stop / safety issue
2. High-impact form correction
3. Range-of-motion correction
4. Tempo correction
5. Motivation
6. Rep announcement
```

Only one primary correction should be spoken at a time.

Conceptual priority:

```ts
type FeedbackPriority =
  "stop" | "critical" | "form" | "range" | "tempo" | "motivation" | "rep";
```

Example:

```text
If unsafe alignment and shallow depth
are detected simultaneously:

Speak:
"Stop and reset your position."

Do not also speak:
"Go lower."
```

---

# 18. Feedback Stability

A correction must not be triggered by one frame.

Example conditions:

```text
Rule violation persists for 300–800 ms

Required landmarks are visible

Confidence is above threshold

The current exercise phase supports the rule

The same feedback is not in cooldown
```

Conceptual logic:

```ts
if (
  result.violated &&
  result.confidence >= minimumConfidence &&
  violationDuration >= rule.holdDurationMs &&
  !feedbackCooldown.isActive(rule.id)
) {
  ttsQueue.enqueue(rule.id);
}
```

This prevents noisy and repetitive coaching.

---

# 19. TTS Cooldown

Each feedback type requires a cooldown.

Examples:

```text
Form correction:
4–8 seconds

Motivational message:
15–30 seconds

Rep announcement:
Per completed repetition if enabled

Repeated critical issue:
2–4 seconds
```

Starting configuration:

```json
{
  "feedbackCooldowns": {
    "form": 5000,
    "tempo": 6000,
    "motivation": 20000,
    "critical": 3000
  }
}
```

These values should be user-configurable where appropriate.

---

# 20. Voice Preferences

Users can control voice feedback.

Settings:

```text
Voice feedback:
On / Off

Rep announcements:
Every rep / Every 5 reps / Off

Correction detail:
Minimal / Normal / Detailed

Language:
Vietnamese / English

Voice speed:
Slow / Normal / Fast

Audio output:
Speaker / Headphones
```

Realtime phrases should be stored locally for supported languages.

Do not call an LLM to translate every correction.

Example local dictionary:

```ts
const feedbackMessages = {
  en: {
    squat_insufficient_depth: "Go a little lower.",
    squat_too_fast: "Slow down.",
    squat_knee_alignment: "Push your knees outward.",
  },

  vi: {
    squat_insufficient_depth: "Hạ thấp thêm một chút.",
    squat_too_fast: "Chậm lại.",
    squat_knee_alignment: "Đẩy đầu gối nhẹ ra ngoài.",
  },
};
```

---

# 21. Offline Operation

Active workout tracking should continue without internet access.

Offline capabilities:

- Camera capture
- Pose detection
- Landmark processing
- Exercise state machine
- Rep counting
- Form detection
- TTS feedback
- Session storage
- Workout completion

Functions requiring a network connection:

- Uploading session data
- Cross-session AI analysis
- Cloud backup
- Updated recommendations
- Server-generated meal plans

When offline:

```text
Complete workout
      ↓
Save session locally
      ↓
Mark session as pending sync
      ↓
Upload when network returns
```

---

# 22. Local Workout Session

During a workout, store data locally.

Conceptual type:

```ts
type LocalWorkoutSession = {
  sessionId: string;
  userId: string;
  workoutId?: string;
  startedAt: string;
  completedAt?: string;
  status: "active" | "completed" | "cancelled" | "pending_sync";
  exercises: LocalExerciseSession[];
};
```

Exercise session:

```ts
type LocalExerciseSession = {
  exerciseId: string;
  setNumber: number;
  detectedReps: DetectedRep[];
  startedAt: string;
  completedAt?: string;
  qualitySummary: ExerciseQualitySummary;
};
```

---

# 23. Raw Rep Data

Each repetition can record:

```ts
type DetectedRep = {
  repIndex: number;
  startedAtMs: number;
  completedAtMs: number;
  durationMs: number;

  rangeOfMotion: {
    minimumAngle?: number;
    maximumAngle?: number;
  };

  tempo: {
    eccentricMs?: number;
    pauseMs?: number;
    concentricMs?: number;
  };

  formIssues: FormIssue[];

  landmarkConfidence: {
    average: number;
    minimum: number;
  };

  valid: boolean;
};
```

Form issue:

```ts
type FormIssue = {
  ruleId: string;
  phase: string;
  severity: "info" | "warning" | "stop";
  measuredValue?: number;
  expectedMin?: number;
  expectedMax?: number;
  detectedAtMs: number;
  durationMs: number;
};
```

---

# 24. Upload Strategy

AIVO should not stream every camera frame to the server.

Default upload:

```text
Session metadata

Exercise metadata

Rep-level metrics

Set-level metrics

Detected form issues

Duration

Tempo

Range of motion

Confidence scores

Completion state

User feedback
```

Camera video should NOT be uploaded by default.

Pose landmarks should not be uploaded unless needed for an explicitly enabled feature.

Recommended upload levels:

```text
Level 1:
Session summary only

Level 2:
Rep-level calculated metrics

Level 3:
Compressed landmark sequence
with explicit user permission

Level 4:
Video
only for an explicit video-analysis feature
```

MVP should use:

```text
Level 2
```

This balances privacy, upload size, and analysis quality.

---

# 25. Raw Data and Derived Data

AIVO should distinguish between:

## Raw Movement Data

Examples:

```text
Timestamped normalized landmarks

Landmark visibility

Frame timestamps

Exercise phase transitions
```

## Derived Movement Data

Examples:

```text
Joint angles

Rep duration

Range of motion

Tempo

Form violations

Rep validity

Set quality
```

## Session Summary

Examples:

```text
Total repetitions

Valid repetitions

Average range of motion

Average tempo

Exercise quality score

Completion rate

Frequent form issues
```

For MVP, upload:

```text
Derived Movement Data
+
Session Summary
```

Store frame-level raw landmarks locally only as long as needed.

---

# 26. Post-Workout Sync API

Endpoint:

```http
POST /api/coach/workouts/sessions
```

Conceptual request:

```json
{
  "sessionId": "session_123",
  "startedAt": "YYYY-MM-DDTHH:mm:ssZ",
  "completedAt": "YYYY-MM-DDTHH:mm:ssZ",
  "durationSeconds": 1800,
  "exercises": [
    {
      "exerciseId": "squat",
      "sets": 3,
      "targetReps": 12,
      "detectedReps": 34,
      "validReps": 31,
      "averageRepDurationMs": 2600,
      "averageRangeOfMotion": {
        "minimumKneeAngle": 94,
        "maximumKneeAngle": 168
      },
      "formIssues": [
        {
          "ruleId": "squat_insufficient_depth",
          "count": 3
        }
      ]
    }
  ],
  "device": {
    "platform": "ios",
    "processingMode": "offline_mediapipe"
  }
}
```

The server must:

1. Authenticate the user.
2. Validate session ownership.
3. Validate payload schema.
4. Reject impossible or malformed metrics.
5. Make the upload idempotent using `sessionId`.
6. Store session data.
7. Queue post-workout calculations.
8. Return sync status.

---

# 27. Post-Workout Processing Flow

```text
Workout Session Uploaded
          ↓
Schema Validation
          ↓
Store Raw and Derived Metrics
          ↓
Calculate Training Load
          ↓
Update Muscle Load State
          ↓
Update Recovery State
          ↓
Update User Body State
          ↓
Update Nutrition State
          ↓
Build Recommendation Context
          ↓
Invoke AI When Useful
          ↓
Generate Recommendations
```

Not every upload requires an immediate expensive AI call.

Deterministic calculations should run first.

---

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

# 60. Final Architecture Rule

```text
During Workout:

MediaPipe
+
Offline Formula Engine
+
Exercise State Machine
+
Rule-Based Corrections
+
Text-to-Speech
```

```text
After Workout:

Raw and Derived Session Data
+
Deterministic Body State
+
Nutrition State
+
Training History
+
Cloudflare Workers AI
```

Result:

```text
Realtime Correction
+
Post-Workout Analysis
+
Meal Recommendation
+
Next Exercise Recommendation
+
Recovery Recommendation
```

AI is used for personalized reasoning and recommendations.

AI is NOT used for frame-by-frame movement detection.

---

# 61. Implementation Notes

This section records how the feature was built, so the next change starts from
what exists and not from what was imagined.

## 61.1 What Was Built

### Shared packages

| Package | What it holds |
| --- | --- |
| `packages/coach-content` | The exercise profiles, the joint angle formulas, the pose smoothing, the state machines, the feedback rules, the message copy and the load model. Pure TypeScript, no device and no server. |
| `packages/types` | The shared contracts: `BodyState`, `CoachRecommendation`, `WorkoutSession`, the readiness categories and the recommendation types. |
| `packages/validation` | The Zod schemas of the upload and of the responses. |
| `packages/i18n` | The bilingual copy of the coach screens, the settings and the navigation. |

### Realtime coach (on device)

| File | Responsibility |
| --- | --- |
| `apps/mobile/src/features/coach/tracking/engine.ts` | The contract of the pose engine: `start`, `stop`, `publish`, `status`. |
| `apps/mobile/src/features/coach/tracking/pose.engine.ts` | The engine that publishes the landmarks of the body to the tracker. |
| `apps/mobile/src/features/coach/tracking/pose-camera.tsx` | The native MediaPipe camera, which detects the pose on the device and asks for the camera permission. |
| `apps/mobile/src/features/coach/tracking/feedback-speaker.ts` | The text to speech of the coach, with the haptic fallback. |
| `apps/mobile/src/features/coach/tracking/voice-preferences.ts` | The preferences of the voice, free of any native import. |
| `apps/mobile/src/features/coach/voice-provider.tsx` | The provider that shares the preferences with the screens. |
| `apps/mobile/src/features/coach/hooks/use-workout.ts` | The live session: it owns the tracker, the speaker and the metrics. |
| `apps/mobile/src/features/coach/storage/session-store.ts` | The local queue of the finished sessions. |
| `apps/mobile/src/features/coach/storage/voice-preferences.ts` | The stored preferences of the voice. |

### Post-workout engine (server)

| File | Responsibility |
| --- | --- |
| `apps/api/src/features/coach/session.service.ts` | The upload, the idempotency and the summaries. |
| `apps/api/src/features/coach/body-state.service.ts` | The deterministic readiness, fatigue and quality scores. |
| `apps/api/src/features/coach/recommendation.service.ts` | The guardrails, the candidates and the nutrition advice. |
| `apps/api/src/features/coach/chat.ai.provider.ts` | The Workers AI call of the chat, with the JSON response format and the fallback. |
| `apps/api/src/features/coach/coach.routes.ts` | The five endpoints of the feature. |
| `apps/api/src/features/coach/coach.schemas.ts` | The OpenAPI schemas of the responses. |
| `apps/api/src/db/repositories/coach.repository.ts` | The D1 access of the four coach tables. |

### Clients

| File | Responsibility |
| --- | --- |
| `apps/mobile/src/features/coach/screens/` | The screens of the coach: home, exercise picker, live session, summary, session history and session detail. |
| `apps/mobile/src/app/(tabs)/coach/` | The routes of the screens. |
| `apps/web/src/features/coach/coach-dashboard.tsx` | The dashboard of the web app. |
| `apps/web/src/features/coach/session-history-screen.tsx` | The list of the sessions of the user. |
| `apps/web/src/features/coach/session-detail-screen.tsx` | The detail of one session. |
| `packages/coach-content/src/session.ts` | The shared view model of a session, so the two clients show the same numbers. |

## 61.2 Architectural Decisions

### The realtime loop never leaves the device

The camera frames, the landmarks and the joint angles never travel to the
server. Only the derived metrics of a finished session are uploaded. The
tracking code lives in `packages/coach-content` and in the mobile app, so the
formulas can be tested without a device and without a server.

### The server computes the state before the AI explains it

`BodyStateService` never calls the model. It returns the readiness, the
fatigue, the quality and the load of every muscle group. The AI is called
afterwards, and only to turn those numbers into sentences. When the AI is
unavailable the response still contains the deterministic recommendations, so
the feature keeps working.

### The AI never receives the landmarks

`CoachAiProvider` receives the session summary, the body state and the
nutrition state. It never receives the frames, the landmarks or the video.
The contract is enforced by the type of the provider and checked by a test.

### The engine is behind an interface

`PoseTrackingEngine` hides MediaPipe from the rest of the app. A test or a
device without the model can publish detections without the native library,
and the coach degrades to manual logging instead of failing.

### The session upload is idempotent

The client sends a `sessionId` it generates on the device. The server looks
the session up by `(userId, sessionId)` before inserting anything, so a retry
after a network failure never creates a second session.

### The rules live in one package

The exercise profiles, the thresholds, the cooldown table and the messages are
declared once in `packages/coach-content`. The mobile app reads them to track
and to speak, and the API reads the load model from the same package, so the
two sides cannot drift apart.

## 61.3 Deviations From The Specification

### The pose detection runs natively, not in JavaScript

The specification describes the MediaPipe Tasks Vision library running in the
JavaScript runtime of the app. That library cannot run in React Native: the
Hermes runtime has no `WebAssembly` and no DOM, and the package also breaks
the Metro bundle of the whole app with a dynamic import that Metro cannot
transform.

The app therefore uses `expo-mediapipe-pose`, a native Expo module that wraps
the same `MediaPipeTasksVision` library in a Swift and a Kotlin
implementation. The model ships with the app, the inference runs on the
device, and the frames never leave it. The deviation is in the binding, not in
the behaviour: the landmarks, the confidence and the model are the ones of the
specification.

### The camera frames come from the native camera

`expo-camera` does not expose a per-frame callback, so the camera adapter
polled `takePictureAsync` and decoded the base64 into bytes. The native camera
of `expo-mediapipe-pose` feeds the detector directly and reports the
landmarks, so the capture loop and the base64 decoding are gone. The detection
runs at the frame limit of the camera instead of the 10 to 15 pictures per
second of the previous adapter.

The camera is behind the `PoseTrackingEngine` interface, so a different
detector only touches the adapter.

### The text to speech is local and the haptics are the fallback

The specification asks for a haptic fallback where the text to speech is not
available. The implementation is the other way around: the text to speech is
the primary channel and the haptics are used when the speech fails, so the
correction is never lost. The visual correction is always shown on the
screen.

### The summaries are built by the client and refined by the server

The specification describes both a local summary (§49) and a server summary
(§50). The client builds the summary of the session it just finished, because
it is the only side that saw the frames. The server recomputes the totals
from the stored rows and returns them, so a tampered client cannot change the
numbers.

### The recommendations are not applied automatically

A recommendation is a suggestion. The client shows it, and the user decides.
No plan is written to the training program without the user confirming it.

## 61.4 Verification

The checks that were run for this feature:

```bash
pnpm --filter api test
pnpm --filter mobile test
pnpm --filter web test
pnpm --filter web test:e2e
pnpm --filter coach-content test
pnpm --filter validation test
pnpm --filter types test
pnpm --filter i18n test
pnpm lint
pnpm check-types
pnpm test
pnpm build
```

The coverage of the feature:

| Area | Where it is tested |
| --- | --- |
| Joint angles, smoothing, state machines | `packages/coach-content/src/*.test.ts` |
| Load model and readiness | `packages/coach-content/src/load.test.ts`, `apps/api/src/features/coach/coach.services.test.ts` |
| The text to speech of the coach | `apps/mobile/src/features/coach/tracking/feedback-speaker.test.ts` |
| The local session queue | `apps/mobile/src/features/coach/storage/session-store.test.ts` |
| The preferences of the voice | `apps/mobile/src/features/coach/storage/voice-preferences.test.ts` |
| The endpoints, the auth and the idempotency | `apps/api/src/features/coach/coach.routes.test.ts` |
| The AI provider and its fallback | `apps/api/src/features/coach/chat.ai.provider.ts`, `apps/api/src/features/coach/chat.service.test.ts` |
| The OpenAPI document | `apps/api/src/openapi/document.test.ts` |
| The dashboard of the web app | `apps/web/src/features/coach/coach-dashboard.test.tsx` |
| The session history and the session detail | `apps/web/src/features/coach/session-history-screen.test.tsx`, `apps/web/src/features/coach/session-detail-screen.test.tsx` |
| The view model of a session | `packages/coach-content/src/session.test.ts` |
| The dashboard in a browser | `apps/web/e2e/coach.spec.ts` |

## 61.5 What Is Not Done Yet

- The pose fixtures of §53 are unit tests of the formulas with hand-written
  landmarks. There is no recorded session of a real person yet, so the
  thresholds have not been tuned against real movement.
- The performance budget of §54 has not been measured on a physical device.
  The capture loop was written for 10 to 15 frames per second, but the real
  frame rate depends on the phone.
- The calibration flow of §55 is not implemented. The thresholds live in
  `packages/coach-content` and are shared by every user of the app.
- The recommendations are shown but not applied. Applying a plan is the next
  step and it needs a confirmation screen.
- The meal recommendation of §37 is only partially implemented. The coach
  reports the protein and the calorie gap from the Nutrition state, but it
  does not yet propose a named dish with an estimated nutrition profile, a
  cost and a preparation time. That part needs the curated food catalogue of
  the Nutrition feature.
- The web app shows the dashboard and the history. The web app does not run a
  live session: the camera of a browser is not used by the coach yet.
