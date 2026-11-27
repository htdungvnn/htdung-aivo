import { z } from "zod";
import { resolver } from "hono-openapi";

import {
  copyDescriptorSchema,
  workoutSessionQuerySchema,
  workoutSessionUploadSchema,
} from "@aivo/validation";

/**
 * The schemas of the coach responses.
 *
 * The schemas live here so the routes and the OpenAPI document describe the
 * same payload.
 */

/** The exercise id of the coach. */
export const coachExerciseIdSchema = z.enum([
  "SQUAT",
  "PUSH_UP",
  "BICEP_CURL",
  "LUNGE",
  "SHOULDER_PRESS",
  "PLANK",
  "GLUTE_BRIDGE",
  "HIP_HINGE",
  "CALF_RAISE",
  "WALL_SIT",
  "SIT_UP",
  "SUPERMAN",
  "KNEE_PUSH_UP",
  "LATERAL_RAISE",
  "TRICEP_DIP",
  "INVERTED_ROW",
  "SINGLE_LEG_GLUTE_BRIDGE",
  "FARMER_CARRY",
  "TORSO_TWIST",
  "JUMPING_JACK",
  "HIGH_KNEES",
  "PLANK_SHOULDER_TAP",
]);

/** The metrics of one exercise of a session. */
export const coachExerciseMetricSchema = z.object({
  exerciseId: coachExerciseIdSchema,
  sets: z.number().int().min(0),
  targetReps: z.number().int().min(0).nullable(),
  detectedReps: z.number().int().min(0),
  validReps: z.number().int().min(0),
  averageRepDurationMs: z.number().min(0).nullable(),
  averageRangeOfMotion: z.object({
    minimumAngle: z.number().min(0).nullable(),
    maximumAngle: z.number().min(0).nullable(),
  }),
  formIssues: z.array(
    z.object({
      ruleId: z.string(),
      count: z.number().int().min(0),
    }),
  ),
});

/** The summary of a workout session. */
export const coachSessionSummarySchema = z.object({
  totalReps: z.number().int().min(0),
  validReps: z.number().int().min(0),
  durationSeconds: z.number().int().min(0),
  completionRate: z.number().min(0).max(1),
  exerciseCount: z.number().int().min(0),
});

/** A workout session. */
export const coachWorkoutSessionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  sessionId: z.string(),
  startedAt: z.string(),
  completedAt: z.string(),
  durationSeconds: z.number().int().min(0),
  perceivedExertion: z.number().int().min(1).max(10).nullable(),
  processingMode: z.string(),
  devicePlatform: z.string(),
  exercises: z.array(coachExerciseMetricSchema),
  summary: coachSessionSummarySchema,
  createdAt: z.string(),
});

/** The muscle load of the body state. */
export const coachMuscleGroupLoadSchema = z.object({
  muscleGroup: z.string(),
  load: z.number().min(0),
  hoursSinceLastSession: z.number().min(0).nullable(),
  readiness: z.number().min(0).max(100),
});

/** The body state of the user. */
export const coachBodyStateSchema = z.object({
  calculatedAt: z.string(),
  readinessScore: z.number().min(0).max(100).nullable(),
  fatigueScore: z.number().min(0).max(100).nullable(),
  recoveryScore: z.number().min(0).max(100).nullable(),
  movementQualityScore: z.number().min(0).max(100).nullable(),
  readiness: z.enum([
    "READY",
    "MOSTLY_READY",
    "MODERATE_RECOVERY_NEEDED",
    "RECOVERY_RECOMMENDED",
    "INSUFFICIENT_DATA",
  ]),
  message: copyDescriptorSchema.nullable(),
  factors: z.array(z.string()),
  muscleGroups: z.array(coachMuscleGroupLoadSchema),
  nutrition: z.object({
    remainingCalories: z.number().nullable(),
    remainingProteinGrams: z.number().nullable(),
  }),
  confidence: z.number().min(0).max(1),
  missingInputs: z.array(z.string()),
});

/** A recommendation of the coach. */
export const coachRecommendationSchema = z.object({
  id: z.string(),
  type: z.enum([
    "EXERCISE",
    "RECOVERY",
    "MEAL",
    "PROTEIN",
    "CALORIE",
    "INTENSITY",
    "MOBILITY",
    "REST",
  ]),
  title: copyDescriptorSchema,
  reason: copyDescriptorSchema,
  payload: z.record(z.string(), z.unknown()).nullable(),
  createdAt: z.string(),
});

/** The response of `GET /coach/body-state`. */
export const coachBodyStateResponseSchema = z.object({
  bodyState: coachBodyStateSchema.nullable(),
});

/** The response of `GET /coach/recommendations`. */
export const coachRecommendationsResponseSchema = z.object({
  recommendations: z.array(coachRecommendationSchema),
  aiUnavailable: z.boolean(),
});

/** The response of `GET /coach/workout-sessions`. */
export const coachWorkoutSessionListSchema = z.object({
  sessions: z.array(coachWorkoutSessionSchema),
});

/** One message of a conversation. */
export const coachChatMessageSchema = z.object({
  id: z.string(),
  conversationId: z.string(),
  role: z.enum(["user", "coach"]),
  content: z.string(),
  createdAt: z.string(),
});

/** A conversation with the coach. */
export const coachConversationSchema = z.object({
  id: z.string(),
  title: z.string().nullable(),
  locale: z.enum(["vi", "en"]),
  messageCount: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** The response of `GET /coach/chat/conversations`. */
export const coachConversationListSchema = z.object({
  conversations: z.array(coachConversationSchema),
});

/** The response of `GET /coach/chat/conversations/:conversationId`. */
export const coachConversationDetailSchema = z.object({
  conversation: coachConversationSchema,
  messages: z.array(coachChatMessageSchema),
});

/** The response of `POST /coach/chat`. */
export const coachChatResponseSchema = z.object({
  conversationId: z.string(),
  answer: z.string(),
  question: coachChatMessageSchema,
  reply: coachChatMessageSchema,
  aiUnavailable: z.boolean(),
});

/** The picture of the anatomy of an exercise. */
export const exerciseAnatomySchema = z.object({
  url: z.string(),
  mediaType: z.string(),
  width: z.number().nullable(),
  height: z.number().nullable(),
});

/** A muscle group an exercise trains. */
export const exerciseMuscleTargetSchema = z.object({
  muscleGroup: z.string(),
  share: z.number().min(0).max(1),
});

/** One phase of the movement of an exercise. */
export const exerciseGuidePhaseSchema = z.object({
  id: z.string(),
  title: copyDescriptorSchema,
  body: copyDescriptorSchema,
  tag: copyDescriptorSchema.nullable(),
});

/** One mistake of the movement of an exercise. */
export const exerciseGuideMistakeSchema = z.object({
  id: z.string(),
  title: copyDescriptorSchema,
  body: copyDescriptorSchema,
});

/** The summary of the setup of the camera of an exercise. */
export const exerciseCameraSummarySchema = z.object({
  angle: copyDescriptorSchema,
  body: copyDescriptorSchema,
});

/** The guide of an exercise. */
export const exerciseGuideSchema = z.object({
  exerciseId: z.string(),
  anatomy: exerciseAnatomySchema.nullable(),
  targetMuscles: z.array(exerciseMuscleTargetSchema),
  phases: z.array(exerciseGuidePhaseSchema),
  mistakes: z.array(exerciseGuideMistakeSchema),
  camera: exerciseCameraSummarySchema.nullable(),
  cameraAngle: z.enum([
    "FRONT",
    "LEFT_SIDE",
    "RIGHT_SIDE",
    "FRONT_DIAGONAL",
  ])
    .nullable(),
});

/** The response of `GET /coach/exercises/:exerciseId/guide`. */
export const exerciseGuideResponseSchema = z.object({
  guide: exerciseGuideSchema,
});

export { workoutSessionQuerySchema, workoutSessionUploadSchema, resolver };
