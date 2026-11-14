/**
 * The profiles of the tracked exercises.
 *
 * A profile is data, not code: the thresholds, the phases, the completion
 * rules and the form rules of an exercise live in one versioned object. The
 * tracker is the same for every exercise, so AIVO can add an exercise without
 * rewriting the engine.
 *
 * The thresholds are calibration values, not biomechanical standards. They
 * are calibrated against the fixtures of the package and are configurable.
 */

import type {
  CameraView,
  ExerciseId,
  ExercisePhase,
  FormSeverity,
} from "@aivo/types";

import type { PoseFeatures } from "./features";

/** The severity of a feedback event, used to arbitrate between the rules. */
export type FeedbackSeverity = "STOP" | "CRITICAL" | "FORM" | "RANGE" | "TEMPO";

/** A rule that detects a form issue from a measurement. */
export type FormRule = {
  id: string;
  exerciseId: ExerciseId;
  /** The phases the rule applies to. */
  phases: ExercisePhase[];
  severity: FormSeverity;
  priority: FeedbackSeverity;
  /** How long the violation must last before the rule fires, in milliseconds. */
  holdDurationMs: number;
  /** How long the coach stays quiet about this rule, in milliseconds. */
  cooldownMs: number;
  /** The measured value the rule compares against its expected range. */
  measure: (features: PoseFeatures) => number | null;
  /** The expected range of the measured value. */
  expectedRange: { min?: number; max?: number };
  /**
   * The direction of the violation.
   *
   * `ABOVE` fires when the measured value is above the maximum, `BELOW` when
   * it is below the minimum, `OUTSIDE` when it is outside of the range in
   * either direction.
   */
  direction: "ABOVE" | "BELOW" | "OUTSIDE";
  /**
   * Whether the rule may only fire while the movement is settled.
   *
   * A rule that reads a range of motion is only meaningful when the user
   * stopped moving: during a fast ascent every angle violates the range.
   */
  requiresStableMovement?: boolean;
};

/**
 * The feedback the coach gives when the user does not reach the bottom of
 * the movement.
 */
export type DepthFeedback = {
  severity: FormSeverity;
  priority: FeedbackSeverity;
  cooldownMs: number;
  /** How long the reversal must last before the feedback fires. */
  holdDurationMs: number;
};

/**
 * The feedback the coach gives when the user moves too fast.
 */
export type TempoFeedback = {
  severity: FormSeverity;
  priority: FeedbackSeverity;
  cooldownMs: number;
  /** The eccentric phase below which the repetition is too fast. */
  minimumEccentricMs: number;
  /** How many fast repetitions in a row are needed before the feedback fires. */
  consecutiveReps: number;
};

/** The rule that decides whether a repetition is complete. */
export type RepCompletionRule = {
  /** The shortest acceptable duration of a repetition, in milliseconds. */
  minimumRepDurationMs: number;
  /** The longest acceptable duration of a repetition, in milliseconds. */
  maximumRepDurationMs: number;
  /** The shortest acceptable duration of a hold, in milliseconds. */
  minimumHoldDurationMs?: number;
};

/** The tracking configuration of an exercise. */
export type ExerciseProfile = {
  exerciseId: ExerciseId;
  /** The version of the thresholds, so a calibration is traceable. */
  version: string;
  /** The camera angle the exercise is tracked from. */
  preferredCameraView: CameraView;
  /** The camera angles the exercise can be tracked from. */
  supportedCameraViews: CameraView[];
  /** The landmarks the exercise needs. */
  requiredLandmarks: number[];
  /** The landmark the primary measurement is built from. */
  primaryMeasurement: "KNEE" | "ELBOW" | "SHOULDER" | "ALIGNMENT";
  /**
   * The measurement of the start position of the movement.
   *
   * The progress of the movement is the share of the way from the start to the
   * bottom: 0 at the start, 1 at the bottom.
   */
  startAngle: number;
  /** The measurement of the bottom of the movement. */
  bottomAngle: number;
  /**
   * The progress the user must leave before a repetition starts.
   *
   * It gives the movement a small tolerance, so a still body does not start a
   * repetition because of a single noisy frame.
   */
  readyThreshold: number;
  /** The progress at which the bottom of the movement is reached. */
  bottomThreshold: number;
  /** Whether the exercise is a hold instead of a repetition. */
  hold: boolean;
  /** The largest deviation of a hold that still counts as a hold. */
  holdGoodMax: number;
  /** The rule that completes a repetition. */
  repCompletion: RepCompletionRule;
  /** The form rules of the exercise. */
  formRules: FormRule[];
  /** The feedback for a movement that did not reach the bottom. */
  depthFeedback: DepthFeedback;
  /** The feedback for a movement that is too fast. */
  tempoFeedback: TempoFeedback;
  /** The confidence a pose needs before it is evaluated. */
  minimumVisibility: number;
  /** The minimum confidence a violation needs before it is spoken. */
  minimumConfidence: number;
  /**
   * How long the body must stay still before a range of motion rule is
   * evaluated, in milliseconds.
   *
   * A rule that reads the shape of the body is only meaningful when the user
   * stopped moving: during a fast ascent every angle violates the range.
   */
  settleDurationMs: number;
  /** The smoothing factor of the landmarks of the exercise. */
  smoothingAlpha: number;
};

/** The landmark indexes every lower body exercise needs. */
const LOWER_BODY_LANDMARKS = [
  11, 12, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32,
];

const UPPER_BODY_LANDMARKS = [
  11, 12, 13, 14, 15, 16, 23, 24, 25, 26,
];

/**
 * The squat profile.
 *
 * A repetition is a full bend of the knees: the knee angle is above 160
 * degrees when standing, below 100 degrees at the bottom, and back above 160
 * degrees when the user stands up again.
 */
const SQUAT: ExerciseProfile = {
  exerciseId: "SQUAT",
  version: "squat-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE", "FRONT_DIAGONAL"],
  requiredLandmarks: LOWER_BODY_LANDMARKS,
  primaryMeasurement: "KNEE",
  startAngle: 160,
  bottomAngle: 100,
  readyThreshold: 0.1,
  bottomThreshold: 0.95,
  hold: false,
  holdGoodMax: 0,
  repCompletion: {
    minimumRepDurationMs: 1_000,
    maximumRepDurationMs: 10_000,
  },
  formRules: [
    {
      id: "squat_excessive_lean",
      exerciseId: "SQUAT",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      priority: "FORM",
      holdDurationMs: 400,
      cooldownMs: 6_000,
      measure: (features) => Math.abs(features.torsoLean),
      expectedRange: { max: 45 },
      direction: "ABOVE",
      requiresStableMovement: true,
    },
    {
      id: "squat_heel_lift",
      exerciseId: "SQUAT",
      phases: ["BOTTOM"],
      severity: "WARNING",
      priority: "FORM",
      holdDurationMs: 300,
      cooldownMs: 8_000,
      measure: (features) => features.heelLift,
      expectedRange: { max: 0.06 },
      direction: "ABOVE",
      requiresStableMovement: true,
    },
    {
      id: "squat_knee_alignment",
      exerciseId: "SQUAT",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      priority: "FORM",
      holdDurationMs: 400,
      cooldownMs: 7_000,
      measure: (features) => Math.abs(features.kneeAsymmetry),
      expectedRange: { max: 10 },
      direction: "ABOVE",
      requiresStableMovement: true,
    },
    {
      id: "squat_incomplete_lockout",
      exerciseId: "SQUAT",
      phases: ["ASCENDING"],
      severity: "INFO",
      priority: "FORM",
      holdDurationMs: 500,
      cooldownMs: 10_000,
      measure: (features) => features.leftKneeAngle,
      expectedRange: { min: 155 },
      direction: "BELOW",
      requiresStableMovement: true,
    },
  ],
  depthFeedback: {
    severity: "WARNING",
    priority: "RANGE",
    cooldownMs: 5_000,
    holdDurationMs: 200,
  },
  tempoFeedback: {
    severity: "WARNING",
    priority: "TEMPO",
    cooldownMs: 6_000,
    minimumEccentricMs: 400,
    consecutiveReps: 2,
  },
  minimumVisibility: 0.6,
  minimumConfidence: 0.65,
  settleDurationMs: 250,
  smoothingAlpha: 0.3,
};

/** The push-up profile. */
const PUSH_UP: ExerciseProfile = {
  exerciseId: "PUSH_UP",
  version: "push-up-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: [...UPPER_BODY_LANDMARKS, 27, 28],
  primaryMeasurement: "ELBOW",
  startAngle: 160,
  bottomAngle: 90,
  readyThreshold: 0.1,
  bottomThreshold: 0.95,
  hold: false,
  holdGoodMax: 0,
  repCompletion: {
    minimumRepDurationMs: 800,
    maximumRepDurationMs: 12_000,
  },
  formRules: [
    {
      id: "push_up_sagging_hip",
      exerciseId: "PUSH_UP",
      phases: ["BOTTOM"],
      severity: "WARNING",
      priority: "FORM",
      holdDurationMs: 500,
      cooldownMs: 8_000,
      measure: (features) => features.torsoLean,
      expectedRange: { max: 20 },
      direction: "ABOVE",
      requiresStableMovement: true,
    },
  ],
  depthFeedback: {
    severity: "WARNING",
    priority: "RANGE",
    cooldownMs: 5_000,
    holdDurationMs: 200,
  },
  tempoFeedback: {
    severity: "WARNING",
    priority: "TEMPO",
    cooldownMs: 6_000,
    minimumEccentricMs: 400,
    consecutiveReps: 2,
  },
  minimumVisibility: 0.6,
  minimumConfidence: 0.65,
  settleDurationMs: 250,
  smoothingAlpha: 0.3,
};

/** The bicep curl profile. */
const BICEP_CURL: ExerciseProfile = {
  exerciseId: "BICEP_CURL",
  version: "bicep-curl-v1",
  preferredCameraView: "FRONT",
  supportedCameraViews: ["FRONT", "FRONT_DIAGONAL"],
  requiredLandmarks: UPPER_BODY_LANDMARKS,
  primaryMeasurement: "ELBOW",
  startAngle: 160,
  bottomAngle: 70,
  readyThreshold: 0.1,
  bottomThreshold: 0.95,
  hold: false,
  holdGoodMax: 0,
  repCompletion: {
    minimumRepDurationMs: 700,
    maximumRepDurationMs: 10_000,
  },
  formRules: [
    {
      id: "bicep_curl_swinging",
      exerciseId: "BICEP_CURL",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      priority: "FORM",
      holdDurationMs: 500,
      cooldownMs: 8_000,
      measure: (features) => Math.abs(features.torsoLean),
      expectedRange: { max: 25 },
      direction: "ABOVE",
      requiresStableMovement: true,
    },
  ],
  depthFeedback: {
    severity: "WARNING",
    priority: "RANGE",
    cooldownMs: 5_000,
    holdDurationMs: 200,
  },
  tempoFeedback: {
    severity: "WARNING",
    priority: "TEMPO",
    cooldownMs: 6_000,
    minimumEccentricMs: 300,
    consecutiveReps: 2,
  },
  minimumVisibility: 0.6,
  minimumConfidence: 0.65,
  settleDurationMs: 250,
  smoothingAlpha: 0.3,
};

/** The lunge profile. */
const LUNGE: ExerciseProfile = {
  exerciseId: "LUNGE",
  version: "lunge-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE", "FRONT_DIAGONAL"],
  requiredLandmarks: LOWER_BODY_LANDMARKS,
  primaryMeasurement: "KNEE",
  startAngle: 160,
  bottomAngle: 110,
  readyThreshold: 0.1,
  bottomThreshold: 0.95,
  hold: false,
  holdGoodMax: 0,
  repCompletion: {
    minimumRepDurationMs: 900,
    maximumRepDurationMs: 12_000,
  },
  formRules: [
    {
      id: "lunge_knee_alignment",
      exerciseId: "LUNGE",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      priority: "FORM",
      holdDurationMs: 400,
      cooldownMs: 7_000,
      measure: (features) => Math.abs(features.kneeAsymmetry),
      expectedRange: { max: 12 },
      direction: "ABOVE",
      requiresStableMovement: true,
    },
  ],
  depthFeedback: {
    severity: "WARNING",
    priority: "RANGE",
    cooldownMs: 5_000,
    holdDurationMs: 200,
  },
  tempoFeedback: {
    severity: "WARNING",
    priority: "TEMPO",
    cooldownMs: 6_000,
    minimumEccentricMs: 400,
    consecutiveReps: 2,
  },
  minimumVisibility: 0.6,
  minimumConfidence: 0.65,
  settleDurationMs: 250,
  smoothingAlpha: 0.3,
};

/** The shoulder press profile. */
const SHOULDER_PRESS: ExerciseProfile = {
  exerciseId: "SHOULDER_PRESS",
  version: "shoulder-press-v1",
  preferredCameraView: "FRONT",
  supportedCameraViews: ["FRONT", "FRONT_DIAGONAL", "LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: UPPER_BODY_LANDMARKS,
  primaryMeasurement: "SHOULDER",
  startAngle: 95,
  bottomAngle: 150,
  readyThreshold: 0.15,
  bottomThreshold: 0.95,
  hold: false,
  holdGoodMax: 0,
  repCompletion: {
    minimumRepDurationMs: 700,
    maximumRepDurationMs: 10_000,
  },
  formRules: [
    {
      id: "shoulder_press_asymmetry",
      exerciseId: "SHOULDER_PRESS",
      phases: ["BOTTOM"],
      severity: "INFO",
      priority: "FORM",
      holdDurationMs: 600,
      cooldownMs: 10_000,
      measure: (features) =>
        Math.abs(features.leftShoulderAngle - features.rightShoulderAngle),
      expectedRange: { max: 15 },
      direction: "ABOVE",
      requiresStableMovement: true,
    },
  ],
  depthFeedback: {
    severity: "WARNING",
    priority: "RANGE",
    cooldownMs: 5_000,
    holdDurationMs: 200,
  },
  tempoFeedback: {
    severity: "WARNING",
    priority: "TEMPO",
    cooldownMs: 6_000,
    minimumEccentricMs: 300,
    consecutiveReps: 2,
  },
  minimumVisibility: 0.6,
  minimumConfidence: 0.65,
  settleDurationMs: 250,
  smoothingAlpha: 0.3,
};

/**
 * The plank profile.
 *
 * A plank is not a repetition: it is a hold. The measurement is the deviation
 * of the body from the straight line, and a hold is counted when the user
 * releases it.
 */
const PLANK: ExerciseProfile = {
  exerciseId: "PLANK",
  version: "plank-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: [11, 12, 23, 24, 25, 26, 27, 28],
  primaryMeasurement: "ALIGNMENT",
  startAngle: 0,
  bottomAngle: 0,
  readyThreshold: 0,
  bottomThreshold: 0,
  hold: true,
  holdGoodMax: 20,
  repCompletion: {
    minimumRepDurationMs: 1_000,
    maximumRepDurationMs: 600_000,
    minimumHoldDurationMs: 5_000,
  },
  formRules: [
    {
      id: "plank_hip_sagging",
      exerciseId: "PLANK",
      phases: ["HOLDING"],
      severity: "WARNING",
      priority: "FORM",
      holdDurationMs: 800,
      cooldownMs: 12_000,
      measure: (features) => Math.abs(features.torsoLean),
      expectedRange: { max: 15 },
      direction: "ABOVE",
      requiresStableMovement: true,
    },
  ],
  depthFeedback: {
    severity: "INFO",
    priority: "RANGE",
    cooldownMs: 8_000,
    holdDurationMs: 200,
  },
  tempoFeedback: {
    severity: "INFO",
    priority: "TEMPO",
    cooldownMs: 8_000,
    minimumEccentricMs: 300,
    consecutiveReps: 3,
  },
  minimumVisibility: 0.6,
  minimumConfidence: 0.65,
  settleDurationMs: 250,
  smoothingAlpha: 0.3,
};

/** Every profile of the MVP, keyed by the exercise. */
export const EXERCISE_PROFILES: Record<ExerciseId, ExerciseProfile> = {
  SQUAT,
  PUSH_UP,
  BICEP_CURL,
  LUNGE,
  SHOULDER_PRESS,
  PLANK,
};

/**
 * The version of every profile.
 *
 * The version is part of the tracking result, so a session can be traced back
 * to the calibration it was measured with.
 */
export const EXERCISE_PROFILE_VERSIONS: Record<ExerciseId, string> =
  Object.fromEntries(
    (Object.keys(EXERCISE_PROFILES) as ExerciseId[]).map((id) => [
      id,
      EXERCISE_PROFILES[id].version,
    ]),
  ) as Record<ExerciseId, string>;

/** The exercises the coach advertises. */
export const SUPPORTED_EXERCISE_IDS = Object.keys(
  EXERCISE_PROFILES,
) as ExerciseId[];

/**
 * The muscle groups each exercise trains, with the contribution of the
 * exercise to each group.
 *
 * The contributions are relative weights, not physiological measurements.
 */
export const MUSCLE_CONTRIBUTIONS: Record<
  ExerciseId,
  Record<string, number>
> = {
  SQUAT: {
    quadriceps: 1.0,
    glutes: 0.9,
    hamstrings: 0.5,
    core: 0.4,
  },
  PUSH_UP: {
    chest: 1.0,
    triceps: 0.8,
    shoulders: 0.6,
    core: 0.5,
  },
  BICEP_CURL: {
    biceps: 1.0,
    forearms: 0.4,
  },
  LUNGE: {
    quadriceps: 0.9,
    glutes: 0.8,
    hamstrings: 0.7,
    core: 0.5,
  },
  SHOULDER_PRESS: {
    shoulders: 1.0,
    triceps: 0.6,
    core: 0.3,
  },
  PLANK: {
    core: 1.0,
    shoulders: 0.4,
  },
};

/**
 * The muscle groups a movement trains, mapped to the family of the group.
 *
 * The recovery state is calculated per family, so a session that trains the
 * quadriceps and one that trains the glutes share the lower-body recovery.
 */
export const MUSCLE_GROUP_FAMILY: Record<string, string> = {
  quadriceps: "LOWER_BODY",
  glutes: "LOWER_BODY",
  hamstrings: "LOWER_BODY",
  chest: "UPPER_BODY",
  triceps: "UPPER_BODY",
  shoulders: "UPPER_BODY",
  biceps: "UPPER_BODY",
  forearms: "UPPER_BODY",
  core: "CORE",
};
