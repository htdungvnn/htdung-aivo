/**
 * The AI Coach engine.
 *
 * The package holds the deterministic parts of the coach: the pose geometry,
 * the exercise profiles, the state machine, the form rules, the feedback
 * arbitration, the training load, the recovery estimate and the movement
 * quality score.
 *
 * Everything here is pure and testable without a camera, without a device
 * and without a network. The realtime loop of the mobile app and the
 * post-workout analysis of the server share this implementation, so the two
 * can never disagree about what a repetition is.
 */

export {
  calculateAngle,
  distance,
  midpoint,
  normalizedLateralOffset,
  tiltFromVertical,
  type Point,
} from "./geometry";

export {
  createLandmarkSmoother,
  createSmoother,
  DEFAULT_SMOOTHING_ALPHA,
  type Landmark,
  type LandmarkSmoother,
  type Smoother,
} from "./smoothing";

export {
  canEvaluatePose,
  extractFeatures,
  kneeValgusOffset,
  LANDMARK,
  unreliableLandmarks,
  type FeatureFailure,
  type PoseFeatures,
  type PoseLandmark,
} from "./features";

export {
  EXERCISE_PROFILES,
  EXERCISE_PROFILE_VERSIONS,
  MUSCLE_CONTRIBUTIONS,
  MUSCLE_GROUP_FAMILY,
  SUPPORTED_EXERCISE_IDS,
  type DepthFeedback,
  type ExerciseProfile,
  type FeedbackSeverity,
  type FormRule,
  type RepCompletionRule,
  type TempoFeedback,
} from "./exercises";

export {
  EXERCISE_CATALOGUE,
  EXERCISE_DIFFICULTIES,
  EXERCISE_EQUIPMENT,
  exerciseMetadataOf,
  exercisesOfFamily,
  isBodyweightOnly,
  MOVEMENT_PATTERNS,
  type ExerciseDifficulty,
  type ExerciseEquipment,
  type ExerciseMetadata,
  type MuscleFamily,
  type MuscleGroup,
} from "./catalogue";

export {
  cameraFacingOfExercise,
  cameraFacingOfView,
  cameraFacingWarning,
  CAMERA_FACING_WARNING,
  isFrontCameraRecommended,
  type CameraFacingWarningId,
  type CoachCameraFacing,
} from "./camera";

export {
  bodyStateView,
  type BodyStateTile,
  type BodyStateView,
} from "./body-state";

export {
  cameraSetupOf,
  CAMERA_VIEWS,
  type CameraSetup,
} from "./camera-setup";

export {
  CAMERA_SETUP_STEPS,
  EXERCISE_GUIDES,
  guideOf,
  type CameraSetupStepId,
  type ExerciseGuide,
} from "./guide";

export {
  createTracker,
  measureProgress,
  type ExerciseTracker,
  type FeedbackEvent,
  type TrackingResult,
} from "./tracker";

export {
  arbitrateFeedback,
  createCooldownState,
  cooldownFor,
  FEEDBACK_COOLDOWNS,
  type CooldownState,
  type FeedbackCandidate,
} from "./feedback";

export {
  FEEDBACK_MESSAGES,
  feedbackMessage,
  formatMessage,
  type CoachLocale,
  type CoachMessages,
} from "./copy";

export {
  accumulateMuscleLoad,
  calculateSessionLoad,
  distributeMuscleLoad,
  estimateExerciseLoad,
} from "./load";

export {
  sessionExerciseView,
  sessionView,
  sessionViews,
  sortFormIssues,
  validRepRate,
  type SessionExerciseView,
  type SessionView,
} from "./session";

export {
  sessionQualityTrend,
  sessionsByExercise,
  sessionTotals,
  type SessionTotals,
} from "./session-totals";

export {
  estimateRecovery,
  readinessCategory,
  type RecoveryEstimate,
  type RecoveryInputs,
} from "./recovery";

export {
  calculateMovementQuality,
  measureConsistency,
  QUALITY_WEIGHTS,
  type QualityInputs,
} from "./quality";

export {
  addNoise,
  buildMovement,
  FIXTURE_FRAME_INTERVAL_MS,
  POSE_FIXTURES,
  replayFixture,
  type PoseFixtureName,
} from "./fixtures";

export {
  PROGRAM_TEMPLATES,
  PROGRAM_TEMPLATE_VERSION,
} from "./programs";

export {
  COACH_CHAT_SAMPLES,
  type CoachChatSample,
  type CoachChatSampleSubject,
} from "./chat-samples";
