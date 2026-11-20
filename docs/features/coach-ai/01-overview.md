> [AIVO — AI Coach Feature Design](README.md) · Part 1 of 7 · [Next →](02-pose-smoothing.md)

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

[AIVO — AI Coach Feature Design](README.md) · Part 1 of 7 · [Next →](02-pose-smoothing.md)
