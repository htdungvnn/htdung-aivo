/**
 * Shared AI Coach contracts for AIVO.
 *
 * The realtime tracking happens on the device and the post-workout analysis
 * happens on the server. These types are the stable surface between the two:
 * the mobile app produces the metrics, the API validates and stores them, and
 * the server owns the body state and the recommendations.
 */

/** The exercises the realtime coach can track. */
export type ExerciseId =
  | "SQUAT"
  | "PUSH_UP"
  | "BICEP_CURL"
  | "LUNGE"
  | "SHOULDER_PRESS"
  | "PLANK";

/** The camera angle an exercise is tracked from. */
export type CameraView = "FRONT" | "LEFT_SIDE" | "RIGHT_SIDE" | "FRONT_DIAGONAL";

/** The phases of an exercise, as the state machine walks through them. */
export type ExercisePhase =
  | "NOT_READY"
  | "READY"
  | "DESCENDING"
  | "BOTTOM"
  | "ASCENDING"
  | "HOLDING";

/**
 * The quality of the pose of the current frame.
 *
 * A pose that is not reliable is never evaluated: the coach asks the user to
 * fix the camera position instead of inventing a correction.
 */
export type PoseQuality = "GOOD" | "LOW_CONFIDENCE" | "BODY_OUT_OF_FRAME";

/** How serious a form issue is. */
export type FormSeverity = "INFO" | "WARNING" | "STOP";

/** A form issue detected during a repetition. */
export type FormIssue = {
  /** The id of the rule that detected the issue. */
  ruleId: string;
  /** The phase the issue was detected in. */
  phase: ExercisePhase;
  severity: FormSeverity;
  /** The measured value that triggered the rule, when there is one. */
  measuredValue: number | null;
  expectedMin: number | null;
  expectedMax: number | null;
  /** How long the violation lasted, in milliseconds. */
  durationMs: number;
};

/** The tempo of a repetition, in milliseconds. */
export type RepTempo = {
  eccentricMs: number | null;
  pauseMs: number | null;
  concentricMs: number | null;
};

/** The metrics of one detected repetition. */
export type RepMetric = {
  repIndex: number;
  durationMs: number;
  minimumAngle: number | null;
  maximumAngle: number | null;
  tempo: RepTempo;
  formIssues: FormIssue[];
  averageConfidence: number;
  minimumConfidence: number;
  /** False when the repetition did not meet the completion rule. */
  valid: boolean;
};

/** The metrics of one exercise of a session. */
export type ExerciseSessionMetric = {
  exerciseId: ExerciseId;
  sets: number;
  targetReps: number | null;
  detectedReps: number;
  validReps: number;
  averageRepDurationMs: number | null;
  averageRangeOfMotion: {
    minimumAngle: number | null;
    maximumAngle: number | null;
  };
  formIssues: {
    ruleId: string;
    count: number;
  }[];
};

/** The summary of a whole workout session. */
export type WorkoutSessionSummary = {
  totalReps: number;
  validReps: number;
  durationSeconds: number;
  completionRate: number;
  exerciseCount: number;
};

/** A workout session uploaded by the device. */
export type WorkoutSession = {
  id: string;
  userId: string;
  /** The client-side id of the session. It makes the upload idempotent. */
  sessionId: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  perceivedExertion: number | null;
  processingMode: string;
  devicePlatform: string;
  exercises: ExerciseSessionMetric[];
  summary: WorkoutSessionSummary;
  createdAt: string;
};

/** The categories the readiness is presented with. */
export type ReadinessCategory =
  | "READY"
  | "MOSTLY_READY"
  | "MODERATE_RECOVERY_NEEDED"
  | "RECOVERY_RECOMMENDED"
  | "INSUFFICIENT_DATA";

/** The load of one muscle group. */
export type MuscleGroupLoad = {
  muscleGroup: string;
  /** The accumulated load, in arbitrary units. */
  load: number;
  /** The hours since the last session that trained this group. */
  hoursSinceLastSession: number | null;
  /** The readiness of this group, from 0 to 100. */
  readiness: number;
};

/** The estimated state of the body after a workout. */
export type BodyState = {
  calculatedAt: string;
  /** The readiness score, from 0 to 100. */
  readinessScore: number | null;
  fatigueScore: number | null;
  recoveryScore: number | null;
  movementQualityScore: number | null;
  /** The category the readiness is presented with. */
  readiness: ReadinessCategory;
  /** The short explanation of the state. */
  message: string | null;
  /** The main factors that shaped the state. */
  factors: string[];
  muscleGroups: MuscleGroupLoad[];
  nutrition: {
    remainingCalories: number | null;
    remainingProteinGrams: number | null;
  };
  /** How much the state can be trusted, from 0 to 1. */
  confidence: number;
  /** The inputs the state could not use. */
  missingInputs: string[];
};

/** The kinds of recommendation the coach produces. */
export type RecommendationType =
  | "EXERCISE"
  | "RECOVERY"
  | "MEAL"
  | "PROTEIN"
  | "CALORIE"
  | "INTENSITY"
  | "MOBILITY"
  | "REST";

/** A recommendation, with the reason it was made. */
export type CoachRecommendation = {
  id: string;
  type: RecommendationType;
  title: string;
  reason: string;
  /** The structured payload of the recommendation, when it has one. */
  payload: Record<string, unknown> | null;
  createdAt: string;
};

/** The response of `GET /coach/body-state`. */
export type BodyStateResponse = {
  bodyState: BodyState | null;
};

/** The response of `GET /coach/recommendations`. */
export type CoachRecommendationResponse = {
  recommendations: CoachRecommendation[];
  /** True when the AI explanation could not be produced. */
  aiUnavailable: boolean;
};

/** The response of `GET /coach/workout-sessions`. */
export type WorkoutSessionListResponse = {
  sessions: WorkoutSession[];
};

/**
 * Stable, public coach error codes.
 *
 * These are safe to expose to clients. Internal failures must always map to
 * `COACH_INTERNAL_ERROR` instead of leaking implementation details.
 */
export type CoachErrorCode =
  | "INVALID_REQUEST"
  | "COACH_SESSION_NOT_FOUND"
  | "COACH_EXERCISE_NOT_FOUND"
  | "COACH_METRICS_OUT_OF_RANGE"
  | "COACH_NO_PLAN"
  | "COACH_AI_UNAVAILABLE"
  | "COACH_INTERNAL_ERROR";
