import type { CopyDescriptor, NullableCopyDescriptor } from "./copy";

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
  | "PLANK"
  | "GLUTE_BRIDGE"
  | "HIP_HINGE"
  | "CALF_RAISE"
  | "WALL_SIT"
  | "SIT_UP"
  | "SUPERMAN"
  | "KNEE_PUSH_UP"
  | "LATERAL_RAISE"
  | "TRICEP_DIP"
  | "INVERTED_ROW"
  | "SINGLE_LEG_GLUTE_BRIDGE"
  | "FARMER_CARRY"
  | "TORSO_TWIST"
  | "JUMPING_JACK"
  | "HIGH_KNEES"
  | "PLANK_SHOULDER_TAP";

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
  /**
   * The short explanation of the state.
   *
   * It is a copy descriptor, like every other sentence of the product: the
   * engine decides which sentence applies, and the client writes the words in
   * the language of the reader.
   */
  message: NullableCopyDescriptor;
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

/**
 * A recommendation, with the reason it was made.
 *
 * The title and the reason are copy descriptors, like every other sentence of
 * the product: the deterministic rules decide which sentence applies and which
 * numbers it is based on, and the client writes the words in the language of
 * the reader.
 */
export type CoachRecommendation = {
  id: string;
  type: RecommendationType;
  /** The title of the recommendation, described and not written. */
  title: CopyDescriptor;
  /** The reason of the recommendation, described and not written. */
  reason: CopyDescriptor;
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
 * Who wrote a message of a conversation.
 *
 * The role is a fact about the conversation, never a claim about the identity
 * of the user.
 */
export type CoachChatRole = "user" | "coach";

/**
 * One message of a conversation with the coach.
 *
 * The coach never produces a number: the answer carries the numbers the
 * deterministic engine calculated, and the model only writes the sentence
 * around them.
 */
export type CoachChatMessage = {
  id: string;
  conversationId: string;
  role: CoachChatRole;
  /** The text of the message. */
  content: string;
  /** The moment the message was written. */
  createdAt: string;
};

/**
 * A conversation with the coach.
 *
 * A conversation is scoped to one user: the messages of another user are
 * never returned.
 */
export type CoachConversation = {
  id: string;
  /** The title of the conversation, when the user gave one. */
  title: string | null;
  /** The locale the conversation is written in. */
  locale: "vi" | "en";
  /** The number of the messages of the conversation. */
  messageCount: number;
  createdAt: string;
  updatedAt: string;
};

/** The response of `GET /coach/chat/conversations`. */
export type CoachConversationListResponse = {
  conversations: CoachConversation[];
};

/** The response of `GET /coach/chat/conversations/:conversationId`. */
export type CoachConversationResponse = {
  conversation: CoachConversation;
  messages: CoachChatMessage[];
};

/**
 * The response of `POST /coach/chat`.
 *
 * The answer is always present. When the model could not be reached, the
 * answer is the deterministic fallback of the coach and `aiUnavailable` is
 * true, so the user is never left without a reply.
 */
export type CoachChatResponse = {
  conversationId: string;
  /** The answer of the coach. */
  answer: string;
  /** The message the user sent, with its identifier. */
  question: CoachChatMessage;
  /** The answer of the coach, with its identifier. */
  reply: CoachChatMessage;
  /** True when the model could not be reached. */
  aiUnavailable: boolean;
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
  | "COACH_CONVERSATION_NOT_FOUND"
  | "COACH_MESSAGE_TOO_LONG"
  | "COACH_RATE_LIMITED"
  | "COACH_INTERNAL_ERROR";
