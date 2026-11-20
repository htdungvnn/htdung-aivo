/**
 * The exercise tracker.
 *
 * The tracker is the deterministic core of the realtime coach. It reads the
 * landmarks of a frame and answers with the phase of the exercise, the
 * repetitions it counted, the form issues it detected and the feedback it
 * wants to speak.
 *
 * The movement is described as a progress between 0 and 1: 0 at the start
 * position and 1 at the bottom of the movement. A repetition is only counted
 * when the user walked from the start position down to the bottom and back up
 * again, inside the duration bounds. A single noisy frame never counts a
 * repetition.
 */

import type {
  ExerciseId,
  ExercisePhase,
  FormIssue,
  FormSeverity,
  PoseQuality,
  RepMetric,
} from "@aivo/types";

import type { ExerciseProfile, FormRule } from "./exercises";
import { EXERCISE_PROFILES } from "./exercises";
import {
  extractFeatures,
  type PoseFeatures,
  type PoseLandmark,
} from "./features";
import {
  createLandmarkSmoother,
  createSmoother,
  type LandmarkSmoother,
  type Smoother,
} from "./smoothing";

/** The feedback the tracker wants to speak. */
export type FeedbackEvent = {
  /** The id of the rule that fired, or a coach message id. */
  ruleId: string;
  severity: FormSeverity;
  priority: "STOP" | "CRITICAL" | "FORM" | "RANGE" | "TEMPO";
  /** The measured value that triggered the rule. */
  measuredValue: number | null;
};

/** The state of the tracker after a frame. */
export type TrackingResult = {
  exerciseId: ExerciseId;
  phase: ExercisePhase;
  quality: PoseQuality;
  /** The number of repetitions that were counted. */
  reps: number;
  /** The number of repetitions that met the completion rule. */
  validReps: number;
  /** The repetition that was just completed. */
  lastRep: RepMetric | null;
  /** The feedback the tracker wants to speak. */
  feedback: FeedbackEvent | null;
  /**
   * The rules that are broken right now.
   *
   * A rule stays in the list while the body breaks it, even before the coach
   * speaks about it. The interface uses the list to show the user where the
   * problem is, so the picture and the correction agree.
   */
  activeRuleIds: string[];
  /** The landmarks that were missing or unreliable. */
  unreliableLandmarks: number[];
  /** The confidence of the pose of the last frame. */
  confidence: number;
  /** The progress of the movement, from 0 to 1. */
  progress: number;
};

/**
 * A rule that is currently violated.
 *
 * The violation carries the moment it started, so the rule only fires when it
 * lasted long enough.
 */
type ActiveViolation = {
  rule: FormRule;
  startedAtMs: number;
  measuredValue: number | null;
};

/**
 * The id of the rule that warns about a movement that is too fast.
 */
const TEMPO_RULE_ID = "coach_too_fast";

/**
 * The id of the rule that explains a movement that was too shallow.
 */
const DEPTH_RULE_ID = "coach_insufficient_depth";

/**
 * The smoothing of a fast exercise.
 *
 * The heavy smoothing of a slow exercise would swallow the movement of a
 * fast one, so a fast exercise is smoothed lightly.
 */
const FAST_SMOOTHING_ALPHA = 0.65;

/**
 * The tracker of one exercise.
 */
export type ExerciseTracker = {
  /** Process a frame and answer with the new state. */
  process(landmarks: PoseLandmark[], timestampMs: number): TrackingResult;
  /** The repetitions the tracker counted. */
  reps(): RepMetric[];
  /** The form issues the tracker detected, grouped by rule. */
  formIssueCounts(): { ruleId: string; count: number }[];
  /** Forget everything, so a new set starts from scratch. */
  reset(): void;
};

/**
 * The order of the feedback priorities.
 *
 * The lower the number, the more important the feedback is.
 */
const PRIORITY_ORDER = {
  STOP: 0,
  CRITICAL: 1,
  FORM: 2,
  RANGE: 3,
  TEMPO: 4,
} as const;

/**
 * Read the primary measurement of a frame.
 *
 * The measurement is the angle the movement of the exercise is defined with.
 */
function primaryMeasurement(
  profile: ExerciseProfile,
  features: PoseFeatures,
): number {
  switch (profile.primaryMeasurement) {
    case "KNEE":
      // The lower of the two knees, so the deepest leg drives the state.
      return Math.min(features.leftKneeAngle, features.rightKneeAngle);
    case "ELBOW":
      return Math.min(features.leftElbowAngle, features.rightElbowAngle);
    case "SHOULDER":
      return Math.max(features.leftShoulderAngle, features.rightShoulderAngle);
    case "TWIST":
      return features.trunkTwistAngle;
    case "ALIGNMENT":
      return Math.abs(features.bodyLineDeviation);
    case "HIP":
      // The lower hip, so the side that lags drives the state.
      return Math.min(features.leftHipAngle, features.rightHipAngle);
    case "TRUNK":
      return features.trunkElevation;
    case "HEEL":
      return (features.leftHeelRaise + features.rightHeelRaise) / 2;
  }
}

/**
 * Whether the body is in the posture of the exercise.
 *
 * A profile without a posture accepts every posture.
 */
function isInPosture(profile: ExerciseProfile, features: PoseFeatures): boolean {
  const range = profile.legElevationRange;

  if (!range) {
    return true;
  }

  if (range.min !== undefined && features.legElevation < range.min) {
    return false;
  }

  return range.max === undefined || features.legElevation <= range.max;
}

/**
 * The progress of the movement, from 0 at the start to 1 at the bottom.
 *
 * The progress always grows when the user moves deeper into the movement,
 * whatever the direction of the angle.
 */
export function measureProgress(
  profile: ExerciseProfile,
  measurement: number,
): number {
  const span = profile.bottomAngle - profile.startAngle;

  if (span === 0) {
    return 0;
  }

  const raw = (measurement - profile.startAngle) / span;

  return Math.max(0, Math.min(1, raw));
}

/**
 * Check whether a measurement violates a rule.
 */
function isViolated(rule: FormRule, measuredValue: number): boolean {
  const { min, max } = rule.expectedRange;

  switch (rule.direction) {
    case "ABOVE":
      return max !== undefined && measuredValue > max;
    case "BELOW":
      return min !== undefined && measuredValue < min;
    case "OUTSIDE":
      if (max !== undefined && measuredValue > max) {
        return true;
      }
      return min !== undefined && measuredValue < min;
  }
}

/**
 * Create the tracker of an exercise.
 *
 * The tracker owns no state of its own: everything it needs lives in the
 * closure, so two trackers never interfere.
 */
export function createTracker(
  exerciseId: ExerciseId,
  profile: ExerciseProfile = EXERCISE_PROFILES[exerciseId],
): ExerciseTracker {
  const landmarkSmoothers = new Map<number, LandmarkSmoother>();

  // A fast movement needs a responsive tracker: the heavy smoothing of a
  // slow exercise would swallow the movement itself. The tempo feedback is
  // off for the same reason: the tempo *is* the exercise.
  const fast = profile.cadence === "FAST";
  const smoothingAlpha = fast ? FAST_SMOOTHING_ALPHA : profile.smoothingAlpha;
  const measurementSmoother: Smoother = createSmoother(smoothingAlpha);

  let phase: ExercisePhase = "NOT_READY";
  let reps: RepMetric[] = [];
  let repIndex = 0;
  let violations = new Map<string, ActiveViolation>();
  let cooldownUntil = new Map<string, number>();
  let formIssues: FormIssue[] = [];
  let lastRep: RepMetric | null = null;
  let lastUnreliable: number[] = [];
  let lastConfidence = 0;
  let progress = 0;

  // The moment the current movement started, and the deepest progress it
  // reached.
  let movementStartedAtMs: number | null = null;
  let deepestProgress = 0;
  // The moment the progress last moved, used to know when the body settles.
  let lastProgressChangeAtMs = 0;
  let lastProgress = 0;
  // Whether the tracker saw the start position inside the posture of the
  // exercise. A profile without a posture is always armed.
  let armed = profile.legElevationRange === undefined;

  // The tempo of the current movement.
  let bottomReachedAtMs: number | null = null;
  let eccentricMs: number | null = null;
  let pauseMs: number | null = null;
  let lastFastRepCount = 0;
  // The eccentric time of the last completed repetition, kept so the tempo
  // feedback can fire after the movement ended.
  let lastEccentricMs: number | null = null;

  const smoothed = (landmarks: PoseLandmark[]): PoseLandmark[] =>
    landmarks.map((landmark, index) => {
      let smoother = landmarkSmoothers.get(index);

      if (!smoother) {
        smoother = createLandmarkSmoother(smoothingAlpha);
        landmarkSmoothers.set(index, smoother);
      }

      return smoother.push(landmark);
    });

  /**
   * The feedback for a movement that did not reach the bottom.
   */
  const depthEvent = (): FeedbackEvent => ({
    ruleId: DEPTH_RULE_ID,
    severity: profile.depthFeedback.severity,
    priority: profile.depthFeedback.priority,
    measuredValue: null,
  });

  /**
   * The feedback for a movement that is too fast.
   *
   * The feedback is spoken once per cooldown: a repetition that is too fast
   * does not need to be announced on every frame.
   */
  const tempoEvent = (timestampMs: number): FeedbackEvent | null => {
    // A fast exercise has no tempo feedback: the tempo *is* the exercise,
    // and every repetition of a jumping jack would be "too fast".
    if (fast) {
      return null;
    }

    const measured = eccentricMs ?? lastEccentricMs;

    if (measured === null) {
      return null;
    }

    if (measured >= profile.tempoFeedback.minimumEccentricMs) {
      return null;
    }

    if (lastFastRepCount < profile.tempoFeedback.consecutiveReps) {
      return null;
    }

    if ((cooldownUntil.get(TEMPO_RULE_ID) ?? 0) > timestampMs) {
      return null;
    }

    return {
      ruleId: TEMPO_RULE_ID,
      severity: profile.tempoFeedback.severity,
      priority: profile.tempoFeedback.priority,
      measuredValue: measured,
    };
  };

  /**
   * Evaluate the form rules of the current phase.
   */
  const evaluateRules = (
    features: PoseFeatures,
    timestampMs: number,
    settled: boolean,
  ): FeedbackEvent | null => {
    let best: FeedbackEvent | null = null;

    for (const rule of profile.formRules) {
      if (!rule.phases.includes(phase)) {
        violations.delete(rule.id);
        continue;
      }

      if (rule.requiresStableMovement && !settled) {
        continue;
      }

      const measuredValue = rule.measure(features);

      if (measuredValue === null) {
        violations.delete(rule.id);
        continue;
      }

      if (!isViolated(rule, measuredValue)) {
        violations.delete(rule.id);
        continue;
      }

      const active = violations.get(rule.id);

      if (!active) {
        violations.set(rule.id, {
          rule,
          startedAtMs: timestampMs,
          measuredValue,
        });
        continue;
      }

      active.measuredValue = measuredValue;

      if (timestampMs - active.startedAtMs < rule.holdDurationMs) {
        continue;
      }

      if ((cooldownUntil.get(rule.id) ?? 0) > timestampMs) {
        continue;
      }

      if (features.confidence < profile.minimumConfidence) {
        continue;
      }

      const event: FeedbackEvent = {
        ruleId: rule.id,
        severity: rule.severity,
        priority: rule.priority,
        measuredValue,
      };

      if (
        !best ||
        PRIORITY_ORDER[event.priority] < PRIORITY_ORDER[best.priority]
      ) {
        best = event;
      }
    }

    return best;
  };

  /**
   * Complete the current repetition.
   */
  const completeRep = (timestampMs: number): void => {
    const startedAtMs = movementStartedAtMs ?? timestampMs;
    const durationMs = timestampMs - startedAtMs;

    const reachedBottom = deepestProgress >= profile.bottomThreshold;

    const minimumDuration = profile.hold
      ? (profile.repCompletion.minimumHoldDurationMs ??
        profile.repCompletion.minimumRepDurationMs)
      : profile.repCompletion.minimumRepDurationMs;

    const valid =
      reachedBottom &&
      durationMs >= minimumDuration &&
      durationMs <= profile.repCompletion.maximumRepDurationMs;

    const rep: RepMetric = {
      repIndex: repIndex + 1,
      durationMs,
      minimumAngle: deepestProgress,
      maximumAngle: null,
      tempo: {
        eccentricMs,
        pauseMs,
        concentricMs:
          bottomReachedAtMs === null
            ? null
            : timestampMs - bottomReachedAtMs,
      },
      formIssues: [],
      averageConfidence: lastConfidence,
      minimumConfidence: lastConfidence,
      valid,
    };

    if (
      !fast &&
      eccentricMs !== null &&
      eccentricMs < profile.tempoFeedback.minimumEccentricMs
    ) {
      lastFastRepCount += 1;
    } else {
      lastFastRepCount = 0;
    }

    lastEccentricMs = eccentricMs;

    repIndex += 1;
    reps = [...reps, rep];
    lastRep = rep;
  };

  /**
   * Forget the current movement, without counting a repetition.
   */
  const abandonMovement = (): void => {
    movementStartedAtMs = null;
    deepestProgress = 0;
    bottomReachedAtMs = null;
    eccentricMs = null;
    pauseMs = null;
  };

  /**
   * The result the tracker answers with.
   */
  const result = (
    quality: PoseQuality,
    feedback: FeedbackEvent | null,
  ): TrackingResult => ({
    exerciseId: profile.exerciseId,
    phase,
    quality,
    reps: reps.length,
    validReps: reps.filter((rep) => rep.valid).length,
    lastRep,
    feedback,
    activeRuleIds: [...violations.keys()],
    unreliableLandmarks: lastUnreliable,
    confidence: lastConfidence,
    progress,
  });

  return {
    process(landmarks: PoseLandmark[], timestampMs: number): TrackingResult {
      const processed = smoothed(landmarks);

      const extraction = extractFeatures(
        processed,
        profile.requiredLandmarks,
        profile.minimumVisibility,
      );

      if ("failure" in extraction) {
        lastUnreliable = extraction.failure.landmarks;

        return result("LOW_CONFIDENCE", null);
      }

      const features = extraction.features;
      lastUnreliable = [];
      lastConfidence = features.confidence;

      const measurement = measurementSmoother.push(
        primaryMeasurement(profile, features),
      );

      progress = measureProgress(profile, measurement);

      // The body is settled when the progress did not move for a moment.
      // A rule that reads a range of motion is only meaningful on a still
      // body: during a fast ascent every angle violates the range.
      if (Math.abs(progress - lastProgress) > 0.01) {
        lastProgress = progress;
        lastProgressChangeAtMs = timestampMs;
      }

      const settled = timestampMs - lastProgressChangeAtMs >= profile.settleDurationMs;

      let feedback: FeedbackEvent | null = null;

      const deviation = Math.abs(measurement - (profile.holdReferenceAngle ?? 0));

      // Outside of the posture of the exercise nothing is counted, and back
      // inside it the tracker waits for the start position: the user lying
      // down for a glute bridge must not complete a repetition.
      if (profile.legElevationRange !== undefined) {
        if (!isInPosture(profile, features)) {
          // Leaving the posture ends a hold: the plank is over when the
          // knees drop. A repetition in progress is simply forgotten.
          if (profile.hold && movementStartedAtMs !== null) {
            completeRep(timestampMs);
          }

          abandonMovement();
          violations = new Map();
          phase = "NOT_READY";
          armed = false;

          return result("GOOD", null);
        }

        if (!armed) {
          const atStart = profile.hold
            ? deviation > profile.holdGoodMax
            : progress <= profile.readyThreshold;

          if (!atStart) {
            return result("GOOD", null);
          }

          armed = true;
        }
      }

      if (profile.hold) {

        if (deviation <= profile.holdGoodMax) {
          if (movementStartedAtMs === null) {
            movementStartedAtMs = timestampMs;
            phase = "HOLDING";
          }
          deepestProgress = 1;
        } else if (movementStartedAtMs !== null) {
          completeRep(timestampMs);
          abandonMovement();
          phase = "READY";
        }
      } else if (phase === "NOT_READY") {
        if (progress > profile.readyThreshold) {
          phase = "DESCENDING";
          movementStartedAtMs = timestampMs;
          deepestProgress = progress;
        }
      } else if (phase === "DESCENDING") {
        deepestProgress = Math.max(deepestProgress, progress);

        if (deepestProgress >= profile.bottomThreshold) {
          phase = "BOTTOM";
          bottomReachedAtMs = timestampMs;
          eccentricMs = timestampMs - (movementStartedAtMs ?? timestampMs);
        }
      } else if (phase === "BOTTOM") {
        if (progress < profile.bottomThreshold * 0.85) {
          phase = "ASCENDING";
          pauseMs = timestampMs - (bottomReachedAtMs ?? timestampMs);
        }
      } else if (phase === "ASCENDING") {
        if (progress <= profile.readyThreshold) {
          completeRep(timestampMs);
          abandonMovement();
          phase = "READY";
        }
      }

      /**
       * The tracker is ready for a new movement.
       *
       * The phase goes back to `NOT_READY` once the user is still at the
       * start position, so the next movement always starts from a known
       * state instead of continuing the previous one.
       */
      if (
        phase === "READY" &&
        movementStartedAtMs === null &&
        progress <= profile.readyThreshold
      ) {
        phase = "NOT_READY";
      }

      // A movement that comes back to the start without reaching the bottom
      // is not a repetition: the coach explains why instead of counting it.
      if (phase === "DESCENDING" && progress <= profile.readyThreshold) {
        const event = depthEvent();

        abandonMovement();
        phase = "READY";

        if ((cooldownUntil.get(DEPTH_RULE_ID) ?? 0) <= timestampMs) {
          cooldownUntil.set(
            DEPTH_RULE_ID,
            timestampMs + profile.depthFeedback.cooldownMs,
          );
          feedback = event;
        }
      }

      const ruleFeedback = evaluateRules(features, timestampMs, settled);

      feedback = ruleFeedback ?? feedback ?? tempoEvent(timestampMs);

      if (feedback) {
        if (feedback.ruleId === TEMPO_RULE_ID) {
          cooldownUntil.set(
            TEMPO_RULE_ID,
            timestampMs + profile.tempoFeedback.cooldownMs,
          );
        }

        const rule = profile.formRules.find(
          (candidate) => candidate.id === feedback!.ruleId,
        );

        if (rule) {
          cooldownUntil.set(rule.id, timestampMs + rule.cooldownMs);

          const issue: FormIssue = {
            ruleId: rule.id,
            phase,
            severity: rule.severity,
            measuredValue: feedback.measuredValue,
            expectedMin: rule.expectedRange.min ?? null,
            expectedMax: rule.expectedRange.max ?? null,
            durationMs: rule.holdDurationMs,
          };

          formIssues = [...formIssues, issue];
        }
      }

      return result("GOOD", feedback);
    },

    reps(): RepMetric[] {
      return reps;
    },

    formIssueCounts(): { ruleId: string; count: number }[] {
      const counts = new Map<string, number>();

      for (const issue of formIssues) {
        counts.set(issue.ruleId, (counts.get(issue.ruleId) ?? 0) + 1);
      }

      return [...counts.entries()].map(([ruleId, count]) => ({
        ruleId,
        count,
      }));
    },

    reset(): void {
      for (const smoother of landmarkSmoothers.values()) {
        smoother.reset();
      }
      measurementSmoother.reset();
      phase = "NOT_READY";
      reps = [];
      repIndex = 0;
      violations = new Map();
      cooldownUntil = new Map();
      formIssues = [];
      lastRep = null;
      lastUnreliable = [];
      lastConfidence = 0;
      progress = 0;
      movementStartedAtMs = null;
      deepestProgress = 0;
      bottomReachedAtMs = null;
      eccentricMs = null;
      pauseMs = null;
      lastFastRepCount = 0;
      lastProgress = 0;
      lastProgressChangeAtMs = 0;
      armed = profile.legElevationRange === undefined;
    },
  };
}
