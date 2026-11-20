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

import { EXERCISE_CATALOGUE, MUSCLE_GROUP_FAMILY } from "./catalogue";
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
  /**
   * The measurement the movement is defined with.
   *
   * `HIP` is the lower shoulder–hip–knee angle, `TRUNK` the elevation of the
   * trunk above the horizontal and `HEEL` the mean height of the heels above
   * the toes, as a share of the shin. For `HEEL` the start and the bottom
   * "angles" hold that ratio.
   */
  primaryMeasurement:
    | "KNEE"
    | "ELBOW"
    | "SHOULDER"
    | "TWIST"
    | "ALIGNMENT"
    | "HIP"
    | "TRUNK"
    | "HEEL";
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
  /**
   * Whether the movement is slow or fast.
   *
   * A slow exercise is the default: the tempo feedback applies and the
   * smoothing is heavy. A fast exercise turns the tempo feedback off,
   * because the tempo _is_ the exercise, and lightens the smoothing, because
   * a fast movement needs a responsive tracker.
   */
  cadence: "SLOW" | "FAST";
  /** The largest deviation of a hold that still counts as a hold. */
  holdGoodMax: number;
  /**
   * The measurement the hold is judged against. The deviation of a hold is
   * `|measurement − holdReferenceAngle|`.
   *
   * It is 0 when the measurement already is a deviation, as for the plank.
   */
  holdReferenceAngle?: number;
  /**
   * The posture the exercise is done in, as a range of `legElevation`.
   *
   * Outside of it nothing starts, and leaving it ends a hold. Once back
   * inside, the tracker waits for the start position before it counts
   * again. Without it, standing up would look like the top of a glute
   * bridge, and a user standing still would hold a plank.
   */
  legElevationRange?: { min?: number; max?: number };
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
  cadence: "SLOW",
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
  // v2: the sagging hip reads the body line instead of the tilt of the
  // trunk, and the posture gate stops a standing curl from counting.
  version: "push-up-v2",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: [...UPPER_BODY_LANDMARKS, 27, 28],
  primaryMeasurement: "ELBOW",
  startAngle: 160,
  bottomAngle: 90,
  readyThreshold: 0.1,
  bottomThreshold: 0.95,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  legElevationRange: { max: 40 },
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
      measure: (features) => features.bodyLineDeviation,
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
  cadence: "SLOW",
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
  cadence: "SLOW",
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
  cadence: "SLOW",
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
  // v2: the alignment is the body line shoulder → hip → ankle instead of the
  // tilt of the trunk from the vertical, which a side plank never satisfied,
  // and the posture gate stops a standing user from holding a plank.
  version: "plank-v2",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: [11, 12, 23, 24, 25, 26, 27, 28],
  primaryMeasurement: "ALIGNMENT",
  startAngle: 0,
  bottomAngle: 0,
  readyThreshold: 0,
  bottomThreshold: 0,
  hold: true,
  cadence: "SLOW",
  holdGoodMax: 20,
  legElevationRange: { max: 40 },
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
      measure: (features) => features.bodyLineDeviation,
      expectedRange: { max: 12 },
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

/** The depth feedback of the exercises of the first phase of the catalogue. */
const STANDARD_DEPTH_FEEDBACK: DepthFeedback = {
  severity: "WARNING",
  priority: "RANGE",
  cooldownMs: 5_000,
  holdDurationMs: 200,
};

/** The tempo feedback of a repetition exercise. */
function standardTempo(minimumEccentricMs: number): TempoFeedback {
  return {
    severity: "WARNING",
    priority: "TEMPO",
    cooldownMs: 6_000,
    minimumEccentricMs,
    consecutiveReps: 2,
  };
}

/** A form rule of the first phase: settled, spoken once per cooldown. */
function settledRule(
  rule: Omit<FormRule, "requiresStableMovement" | "priority" | "holdDurationMs" | "cooldownMs"> &
    Partial<Pick<FormRule, "holdDurationMs" | "cooldownMs">>,
): FormRule {
  return {
    priority: "FORM",
    holdDurationMs: 400,
    cooldownMs: 8_000,
    requiresStableMovement: true,
    ...rule,
  };
}

/** The tracking defaults every profile of the first phase shares. */
const TRACKING_DEFAULTS = {
  minimumVisibility: 0.6,
  minimumConfidence: 0.65,
  settleDurationMs: 250,
  smoothingAlpha: 0.3,
} as const;

/** A body on the floor: the line ankle → hip is close to horizontal. */
const ON_THE_FLOOR = { max: 40 };

/** A standing body: the line ankle → hip is closer to vertical. */
const STANDING = { min: 35 };

/** The lower of the two angles of a pair. */
const lower = (left: number, right: number): number => Math.min(left, right);

/**
 * The glute bridge profile.
 *
 * Lying on the back, knees bent: the hips rise until the body is straight
 * from the shoulders to the knees. The hip angle opens from about 130 to
 * about 175 degrees, so the "bottom" of the profile is the top of the bridge.
 */
const GLUTE_BRIDGE: ExerciseProfile = {
  exerciseId: "GLUTE_BRIDGE",
  version: "glute-bridge-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: LOWER_BODY_LANDMARKS,
  primaryMeasurement: "HIP",
  startAngle: 130,
  bottomAngle: 165,
  readyThreshold: 0.15,
  bottomThreshold: 0.9,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  legElevationRange: ON_THE_FLOOR,
  repCompletion: { minimumRepDurationMs: 1_000, maximumRepDurationMs: 12_000 },
  formRules: [
    settledRule({
      id: "glute_bridge_uneven_hips",
      exerciseId: "GLUTE_BRIDGE",
      phases: ["DESCENDING", "BOTTOM"],
      severity: "WARNING",
      measure: (features) => Math.abs(features.leftHipAngle - features.rightHipAngle),
      expectedRange: { max: 10 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(400),
  ...TRACKING_DEFAULTS,
};

/**
 * The hip hinge profile.
 *
 * Standing, the hips move back and the trunk tilts forwards while the knees
 * stay almost straight. It is the unloaded pattern of a Romanian deadlift;
 * the profile never claims to judge a loaded lift.
 */
const HIP_HINGE: ExerciseProfile = {
  exerciseId: "HIP_HINGE",
  version: "hip-hinge-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: LOWER_BODY_LANDMARKS,
  primaryMeasurement: "HIP",
  startAngle: 165,
  bottomAngle: 105,
  readyThreshold: 0.1,
  bottomThreshold: 0.95,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  legElevationRange: STANDING,
  repCompletion: { minimumRepDurationMs: 1_200, maximumRepDurationMs: 12_000 },
  formRules: [
    settledRule({
      id: "hip_hinge_squatting",
      exerciseId: "HIP_HINGE",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      measure: (features) => lower(features.leftKneeAngle, features.rightKneeAngle),
      expectedRange: { min: 140 },
      direction: "BELOW",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(500),
  ...TRACKING_DEFAULTS,
};

/**
 * The calf raise profile.
 *
 * The heels rise above the toes. The measurement is the mean height of the
 * heels as a share of the shin, so the start and the bottom are ratios.
 */
const CALF_RAISE: ExerciseProfile = {
  exerciseId: "CALF_RAISE",
  version: "calf-raise-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: LOWER_BODY_LANDMARKS,
  primaryMeasurement: "HEEL",
  startAngle: 0.02,
  bottomAngle: 0.12,
  readyThreshold: 0.15,
  bottomThreshold: 0.9,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  legElevationRange: STANDING,
  repCompletion: { minimumRepDurationMs: 700, maximumRepDurationMs: 10_000 },
  formRules: [
    settledRule({
      id: "calf_raise_uneven",
      exerciseId: "CALF_RAISE",
      phases: ["DESCENDING", "BOTTOM"],
      severity: "WARNING",
      measure: (features) => Math.abs(features.leftHeelRaise - features.rightHeelRaise),
      expectedRange: { max: 0.06 },
      direction: "ABOVE",
    }),
    settledRule({
      id: "calf_raise_bent_knees",
      exerciseId: "CALF_RAISE",
      phases: ["DESCENDING", "BOTTOM"],
      severity: "INFO",
      measure: (features) => lower(features.leftKneeAngle, features.rightKneeAngle),
      expectedRange: { min: 155 },
      direction: "BELOW",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(300),
  ...TRACKING_DEFAULTS,
};

/**
 * The wall sit profile.
 *
 * A hold: the back against a wall, the knees close to a right angle. The
 * hold lasts while the lower knee stays within 20 degrees of 95 degrees.
 */
const WALL_SIT: ExerciseProfile = {
  exerciseId: "WALL_SIT",
  version: "wall-sit-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: LOWER_BODY_LANDMARKS,
  primaryMeasurement: "KNEE",
  startAngle: 0,
  bottomAngle: 0,
  readyThreshold: 0,
  bottomThreshold: 0,
  hold: true,
  cadence: "SLOW",
  holdGoodMax: 20,
  holdReferenceAngle: 95,
  legElevationRange: STANDING,
  repCompletion: {
    minimumRepDurationMs: 1_000,
    maximumRepDurationMs: 600_000,
    minimumHoldDurationMs: 5_000,
  },
  formRules: [
    settledRule({
      id: "wall_sit_too_high",
      exerciseId: "WALL_SIT",
      phases: ["HOLDING"],
      severity: "INFO",
      holdDurationMs: 800,
      cooldownMs: 10_000,
      measure: (features) => lower(features.leftKneeAngle, features.rightKneeAngle),
      expectedRange: { max: 110 },
      direction: "ABOVE",
    }),
    settledRule({
      id: "wall_sit_leaning_forward",
      exerciseId: "WALL_SIT",
      phases: ["HOLDING"],
      severity: "WARNING",
      holdDurationMs: 800,
      cooldownMs: 10_000,
      measure: (features) => Math.abs(features.torsoLean),
      expectedRange: { max: 20 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: { ...STANDARD_DEPTH_FEEDBACK, severity: "INFO", cooldownMs: 8_000 },
  tempoFeedback: { ...standardTempo(300), severity: "INFO", consecutiveReps: 3 },
  ...TRACKING_DEFAULTS,
};

/**
 * The sit-up profile.
 *
 * Lying on the back, knees bent: the trunk rises from the floor to about 60
 * degrees and lowers again.
 */
const SIT_UP: ExerciseProfile = {
  exerciseId: "SIT_UP",
  version: "sit-up-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: LOWER_BODY_LANDMARKS,
  primaryMeasurement: "TRUNK",
  startAngle: 10,
  bottomAngle: 60,
  readyThreshold: 0.1,
  bottomThreshold: 0.95,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  legElevationRange: ON_THE_FLOOR,
  repCompletion: { minimumRepDurationMs: 1_000, maximumRepDurationMs: 10_000 },
  formRules: [
    settledRule({
      id: "sit_up_straight_legs",
      exerciseId: "SIT_UP",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      measure: (features) => lower(features.leftKneeAngle, features.rightKneeAngle),
      expectedRange: { max: 120 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(400),
  ...TRACKING_DEFAULTS,
};

/**
 * The superman profile.
 *
 * A hold, lying face down: the chest and the legs lift a little off the
 * floor. The hold lasts while the trunk stays within 10 degrees of 18
 * degrees above the floor.
 */
const SUPERMAN: ExerciseProfile = {
  exerciseId: "SUPERMAN",
  version: "superman-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: [11, 12, 23, 24, 25, 26, 27, 28],
  primaryMeasurement: "TRUNK",
  startAngle: 0,
  bottomAngle: 0,
  readyThreshold: 0,
  bottomThreshold: 0,
  hold: true,
  cadence: "SLOW",
  holdGoodMax: 10,
  holdReferenceAngle: 18,
  legElevationRange: ON_THE_FLOOR,
  repCompletion: {
    minimumRepDurationMs: 1_000,
    maximumRepDurationMs: 120_000,
    minimumHoldDurationMs: 5_000,
  },
  formRules: [
    settledRule({
      id: "superman_too_high",
      exerciseId: "SUPERMAN",
      phases: ["HOLDING"],
      severity: "WARNING",
      holdDurationMs: 600,
      cooldownMs: 10_000,
      measure: (features) => features.trunkElevation,
      expectedRange: { max: 25 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: { ...STANDARD_DEPTH_FEEDBACK, severity: "INFO", cooldownMs: 8_000 },
  tempoFeedback: { ...standardTempo(300), severity: "INFO", consecutiveReps: 3 },
  ...TRACKING_DEFAULTS,
};

/**
 * The knee push-up profile.
 *
 * A push-up on the knees: the easier step before the full push-up. The body
 * stays straight from the shoulders to the knees.
 */
const KNEE_PUSH_UP: ExerciseProfile = {
  exerciseId: "KNEE_PUSH_UP",
  version: "knee-push-up-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: [...UPPER_BODY_LANDMARKS, 27, 28],
  primaryMeasurement: "ELBOW",
  startAngle: 160,
  bottomAngle: 90,
  readyThreshold: 0.1,
  bottomThreshold: 0.95,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  legElevationRange: ON_THE_FLOOR,
  repCompletion: { minimumRepDurationMs: 800, maximumRepDurationMs: 12_000 },
  formRules: [
    settledRule({
      id: "knee_push_up_hip_bend",
      exerciseId: "KNEE_PUSH_UP",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      holdDurationMs: 500,
      measure: (features) => lower(features.leftHipAngle, features.rightHipAngle),
      expectedRange: { min: 150 },
      direction: "BELOW",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(400),
  ...TRACKING_DEFAULTS,
};

/**
 * The lateral raise profile.
 *
 * Standing, the arms rise to the side up to the height of the shoulders.
 * The measurement is the larger shoulder angle, as for the shoulder press.
 */
const LATERAL_RAISE: ExerciseProfile = {
  exerciseId: "LATERAL_RAISE",
  version: "lateral-raise-v1",
  preferredCameraView: "FRONT",
  supportedCameraViews: ["FRONT", "FRONT_DIAGONAL"],
  requiredLandmarks: UPPER_BODY_LANDMARKS,
  primaryMeasurement: "SHOULDER",
  startAngle: 25,
  bottomAngle: 80,
  readyThreshold: 0.15,
  bottomThreshold: 0.95,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  // No posture gate: the ankles are not required from the front, and no
  // other posture produces the same shoulder angles.
  repCompletion: { minimumRepDurationMs: 700, maximumRepDurationMs: 10_000 },
  formRules: [
    settledRule({
      id: "lateral_raise_too_high",
      exerciseId: "LATERAL_RAISE",
      phases: ["BOTTOM"],
      severity: "INFO",
      measure: (features) => Math.max(features.leftShoulderAngle, features.rightShoulderAngle),
      expectedRange: { max: 105 },
      direction: "ABOVE",
    }),
    settledRule({
      id: "lateral_raise_asymmetry",
      exerciseId: "LATERAL_RAISE",
      phases: ["DESCENDING", "BOTTOM"],
      severity: "WARNING",
      measure: (features) =>
        Math.abs(features.leftShoulderAngle - features.rightShoulderAngle),
      expectedRange: { max: 15 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(300),
  ...TRACKING_DEFAULTS,
};

/**
 * The tricep dip profile.
 *
 * The hands rest on the edge of a chair and the body lowers between the
 * arms. The measurement is the elbow angle: the arms are straight at the
 * top and folded at the bottom.
 */
const TRICEP_DIP: ExerciseProfile = {
  exerciseId: "TRICEP_DIP",
  version: "tricep-dip-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE", "FRONT_DIAGONAL"],
  requiredLandmarks: UPPER_BODY_LANDMARKS,
  primaryMeasurement: "ELBOW",
  startAngle: 175,
  bottomAngle: 95,
  readyThreshold: 0.1,
  bottomThreshold: 0.95,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  repCompletion: { minimumRepDurationMs: 800, maximumRepDurationMs: 12_000 },
  formRules: [
    settledRule({
      id: "tricep_dip_leaning_forward",
      exerciseId: "TRICEP_DIP",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      measure: (features) => Math.abs(features.torsoLean),
      expectedRange: { max: 15 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(400),
  ...TRACKING_DEFAULTS,
};

/**
 * The inverted row profile.
 *
 * The body hangs under a table and the chest is pulled towards the edge.
 * The measurement is the elbow angle: the arms are straight at the bottom
 * and folded at the top of the pull.
 */
const INVERTED_ROW: ExerciseProfile = {
  exerciseId: "INVERTED_ROW",
  version: "inverted-row-v1",
  preferredCameraView: "FRONT",
  supportedCameraViews: ["FRONT", "FRONT_DIAGONAL"],
  requiredLandmarks: UPPER_BODY_LANDMARKS,
  primaryMeasurement: "ELBOW",
  startAngle: 180,
  bottomAngle: 90,
  readyThreshold: 0.1,
  bottomThreshold: 0.95,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  repCompletion: { minimumRepDurationMs: 800, maximumRepDurationMs: 12_000 },
  formRules: [
    settledRule({
      id: "inverted_row_asymmetry",
      exerciseId: "INVERTED_ROW",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      measure: (features) =>
        Math.abs(features.leftElbowAngle - features.rightElbowAngle),
      expectedRange: { max: 20 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(400),
  ...TRACKING_DEFAULTS,
};

/**
 * The single-leg glute bridge profile.
 *
 * Lying on the back with one leg extended: the hips rise until the body is
 * straight from the shoulders to the raised knee. The measurement is the hip
 * angle of the raised side.
 */
const SINGLE_LEG_GLUTE_BRIDGE: ExerciseProfile = {
  exerciseId: "SINGLE_LEG_GLUTE_BRIDGE",
  version: "single-leg-glute-bridge-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: LOWER_BODY_LANDMARKS,
  primaryMeasurement: "HIP",
  startAngle: 130,
  bottomAngle: 160,
  readyThreshold: 0.15,
  bottomThreshold: 0.9,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  legElevationRange: ON_THE_FLOOR,
  repCompletion: { minimumRepDurationMs: 1_000, maximumRepDurationMs: 12_000 },
  formRules: [
    settledRule({
      id: "single_leg_glute_bridge_uneven_hips",
      exerciseId: "SINGLE_LEG_GLUTE_BRIDGE",
      phases: ["DESCENDING", "BOTTOM", "ASCENDING"],
      severity: "WARNING",
      // The trunk drops towards the floor when the hips are not level, so
      // the height of the trunk above the floor reads the unevenness.
      measure: (features) => features.trunkElevation,
      expectedRange: { min: -20 },
      direction: "BELOW",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(400),
  ...TRACKING_DEFAULTS,
};

/**
 * The farmer carry profile.
 *
 * The user walks carrying a weight in each hand. The measurement is the
 * elevation of the trunk: the carry is a hold, and a trunk that leans is
 * not a carry.
 */
const FARMER_CARRY: ExerciseProfile = {
  exerciseId: "FARMER_CARRY",
  version: "farmer-carry-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: LOWER_BODY_LANDMARKS,
  primaryMeasurement: "TRUNK",
  startAngle: 0,
  bottomAngle: 0,
  readyThreshold: 0,
  bottomThreshold: 0,
  hold: true,
  cadence: "SLOW",
  holdGoodMax: 12,
  holdReferenceAngle: 90,
  legElevationRange: STANDING,
  repCompletion: {
    minimumRepDurationMs: 1_000,
    maximumRepDurationMs: 600_000,
    minimumHoldDurationMs: 5_000,
  },
  formRules: [
    settledRule({
      id: "farmer_carry_leaning",
      exerciseId: "FARMER_CARRY",
      phases: ["HOLDING"],
      severity: "WARNING",
      holdDurationMs: 800,
      cooldownMs: 10_000,
      measure: (features) => Math.abs(features.torsoLean),
      expectedRange: { max: 6 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: { ...STANDARD_DEPTH_FEEDBACK, severity: "INFO", cooldownMs: 8_000 },
  tempoFeedback: { ...standardTempo(300), severity: "INFO", consecutiveReps: 3 },
  ...TRACKING_DEFAULTS,
};

/**
 * The torso twist profile.
 *
 * Standing, the trunk turns from one side to the other. The measurement is
 * the elevation of the trunk, and the profile watches the angle of the
 * shoulders instead: the shoulders turn with the trunk.
 */
const TORSO_TWIST: ExerciseProfile = {
  exerciseId: "TORSO_TWIST",
  version: "torso-twist-v1",
  preferredCameraView: "FRONT",
  supportedCameraViews: ["FRONT", "FRONT_DIAGONAL"],
  requiredLandmarks: [...UPPER_BODY_LANDMARKS, 23, 24],
  primaryMeasurement: "TWIST",
  startAngle: 5,
  bottomAngle: 40,
  readyThreshold: 0.15,
  bottomThreshold: 0.95,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  repCompletion: { minimumRepDurationMs: 700, maximumRepDurationMs: 10_000 },
  formRules: [
    settledRule({
      id: "torso_twist_asymmetry",
      exerciseId: "TORSO_TWIST",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      measure: (features) => features.trunkTwistAngle,
      expectedRange: { max: 50 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(300),
  ...TRACKING_DEFAULTS,
};

/**
 * The jumping jack profile.
 *
 * A fast exercise: the arms open above the head and the legs open at the
 * same time. The tempo feedback is off, because the tempo *is* the
 * exercise, and the smoothing is light, because a fast movement needs a
 * responsive tracker.
 */
const JUMPING_JACK: ExerciseProfile = {
  exerciseId: "JUMPING_JACK",
  version: "jumping-jack-v1",
  preferredCameraView: "FRONT",
  supportedCameraViews: ["FRONT", "FRONT_DIAGONAL"],
  requiredLandmarks: UPPER_BODY_LANDMARKS,
  primaryMeasurement: "SHOULDER",
  startAngle: 10,
  bottomAngle: 95,
  readyThreshold: 0.15,
  bottomThreshold: 0.95,
  hold: false,
  cadence: "FAST",
  holdGoodMax: 0,
  repCompletion: { minimumRepDurationMs: 250, maximumRepDurationMs: 3_000 },
  formRules: [
    settledRule({
      id: "jumping_jack_asymmetry",
      exerciseId: "JUMPING_JACK",
      phases: ["BOTTOM"],
      severity: "WARNING",
      measure: (features) =>
        Math.abs(features.leftShoulderAngle - features.rightShoulderAngle),
      expectedRange: { max: 15 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(300),
  ...TRACKING_DEFAULTS,
};

/**
 * The high knees profile.
 *
 * A fast exercise: the knees lift to the waist in turn. The measurement is
 * the knee angle, and the profile watches the knee that is lower.
 */
const HIGH_KNEES: ExerciseProfile = {
  exerciseId: "HIGH_KNEES",
  version: "high-knees-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: LOWER_BODY_LANDMARKS,
  primaryMeasurement: "KNEE",
  startAngle: 178,
  bottomAngle: 145,
  readyThreshold: 0.15,
  bottomThreshold: 0.95,
  hold: false,
  cadence: "FAST",
  holdGoodMax: 0,
  legElevationRange: STANDING,
  repCompletion: { minimumRepDurationMs: 250, maximumRepDurationMs: 3_000 },
  formRules: [
    settledRule({
      id: "high_knees_leaning_back",
      exerciseId: "HIGH_KNEES",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      measure: (features) => Math.abs(features.torsoLean),
      expectedRange: { max: 12 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(300),
  ...TRACKING_DEFAULTS,
};

/**
 * The plank shoulder tap profile.
 *
 * A plank on the hands, and one shoulder is tapped with the other hand.
 * The measurement is the angle of the folded arm: the arm that leaves the
 * torso is the one with the smaller shoulder angle.
 */
const PLANK_SHOULDER_TAP: ExerciseProfile = {
  exerciseId: "PLANK_SHOULDER_TAP",
  version: "plank-shoulder-tap-v1",
  preferredCameraView: "LEFT_SIDE",
  supportedCameraViews: ["LEFT_SIDE", "RIGHT_SIDE"],
  requiredLandmarks: [...UPPER_BODY_LANDMARKS, 27, 28],
  primaryMeasurement: "ELBOW",
  startAngle: 175,
  bottomAngle: 60,
  readyThreshold: 0.15,
  bottomThreshold: 0.95,
  hold: false,
  cadence: "SLOW",
  holdGoodMax: 0,
  legElevationRange: { max: 40 },
  repCompletion: { minimumRepDurationMs: 500, maximumRepDurationMs: 8_000 },
  formRules: [
    settledRule({
      id: "plank_shoulder_tap_hip_sagging",
      exerciseId: "PLANK_SHOULDER_TAP",
      phases: ["BOTTOM", "ASCENDING"],
      severity: "WARNING",
      holdDurationMs: 500,
      measure: (features) => Math.abs(features.bodyLineDeviation),
      expectedRange: { max: 10 },
      direction: "ABOVE",
    }),
  ],
  depthFeedback: STANDARD_DEPTH_FEEDBACK,
  tempoFeedback: standardTempo(300),
  ...TRACKING_DEFAULTS,
};

/** Every profile, keyed by the exercise. */
export const EXERCISE_PROFILES: Record<ExerciseId, ExerciseProfile> = {
  SQUAT,
  PUSH_UP,
  BICEP_CURL,
  LUNGE,
  SHOULDER_PRESS,
  PLANK,
  GLUTE_BRIDGE,
  HIP_HINGE,
  CALF_RAISE,
  WALL_SIT,
  SIT_UP,
  SUPERMAN,
  KNEE_PUSH_UP,
  LATERAL_RAISE,
  TRICEP_DIP,
  INVERTED_ROW,
  SINGLE_LEG_GLUTE_BRIDGE,
  FARMER_CARRY,
  TORSO_TWIST,
  JUMPING_JACK,
  HIGH_KNEES,
  PLANK_SHOULDER_TAP,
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
 * The table is read from the catalogue, so the load, the recovery and the
 * metadata the clients show can never disagree.
 */
export const MUSCLE_CONTRIBUTIONS: Record<ExerciseId, Record<string, number>> =
  Object.fromEntries(
    (Object.keys(EXERCISE_CATALOGUE) as ExerciseId[]).map((id) => [
      id,
      { ...EXERCISE_CATALOGUE[id].muscles },
    ]),
  ) as Record<ExerciseId, Record<string, number>>;

export { MUSCLE_GROUP_FAMILY };
