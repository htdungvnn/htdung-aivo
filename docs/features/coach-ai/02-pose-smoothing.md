> [AIVO — AI Coach Feature Design](README.md) · Part 2 of 7 · [← Previous](01-overview.md) · [Next →](03-tts-cooldown.md)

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

[AIVO — AI Coach Feature Design](README.md) · Part 2 of 7 · [← Previous](01-overview.md) · [Next →](03-tts-cooldown.md)
