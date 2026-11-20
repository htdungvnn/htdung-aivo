> [AIVO — AI Coach Feature Design](README.md) · Part 3 of 7 · [← Previous](02-pose-smoothing.md) · [Next →](04-body-state-engine.md)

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

[AIVO — AI Coach Feature Design](README.md) · Part 3 of 7 · [← Previous](02-pose-smoothing.md) · [Next →](04-body-state-engine.md)
