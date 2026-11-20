import { z } from "zod";

/**
 * The shared coach request validation.
 *
 * The metrics of a workout session are calculated on the device. The server
 * therefore validates them carefully instead of trusting them: a metric that
 * is outside of the physically possible range is a mistake or an attack, not
 * a result.
 */

/** The exercises the coach accepts. */
export const exerciseIdSchema = z.enum([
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

/**
 * The longest workout session the server accepts, in seconds.
 *
 * Four hours is far beyond a normal session and still leaves room for a long
 * endurance class.
 */
export const MAX_SESSION_DURATION_SECONDS = 4 * 60 * 60;

/** The largest number of repetitions the server accepts for one exercise. */
export const MAX_REPS_PER_EXERCISE = 200;

/** The largest number of exercises one session may contain. */
export const MAX_EXERCISES_PER_SESSION = 30;

/** The largest number of sets one exercise may declare. */
export const MAX_SETS_PER_EXERCISE = 50;

/** The largest joint angle that can be reported, in degrees. */
export const MAX_JOINT_ANGLE = 360;

/** The largest duration of a single repetition, in milliseconds. */
export const MAX_REP_DURATION_MS = 60_000;

/** The device platforms the session upload accepts. */
export const devicePlatformSchema = z.enum(["ios", "android", "web", "unknown"]);

/** How the pose tracking was performed on the device. */
export const processingModeSchema = z.enum([
  "offline_mediapipe",
  "offline_mediapipe_low_power",
  "manual",
  "unknown",
]);

/** A confidence reported by the device. */
const confidenceSchema = z.number().min(0).max(1);

/** An angle reported by the device, in degrees. */
const angleSchema = z.number().min(0).max(MAX_JOINT_ANGLE);

/** A form issue count reported by the device. */
const formIssueCountSchema = z.object({
  ruleId: z.string().trim().min(1).max(64),
  count: z.number().int().min(0).max(MAX_REPS_PER_EXERCISE),
});

/** The metrics of one exercise of an uploaded session. */
export const exerciseSessionMetricSchema = z.object({
  exerciseId: exerciseIdSchema,
  sets: z.number().int().min(0).max(MAX_SETS_PER_EXERCISE),
  targetReps: z.number().int().min(0).max(MAX_REPS_PER_EXERCISE).optional(),
  detectedReps: z.number().int().min(0).max(MAX_REPS_PER_EXERCISE),
  validReps: z.number().int().min(0).max(MAX_REPS_PER_EXERCISE),
  averageRepDurationMs: z.number().min(0).max(MAX_REP_DURATION_MS).optional(),
  averageRangeOfMotion: z
    .object({
      minimumAngle: angleSchema.optional(),
      maximumAngle: angleSchema.optional(),
    })
    .optional(),
  formIssues: z.array(formIssueCountSchema).max(50).default([]),
});

/**
 * The body of `POST /coach/workout-sessions`.
 *
 * The relations between the values are checked as well: a session cannot end
 * before it starts, and a session cannot contain more valid repetitions than
 * detected repetitions. Both are mistakes of the device, and accepting them
 * would corrupt the training load.
 */
export const workoutSessionUploadSchema = z
  .object({
    /**
     * The client-side id of the session.
     *
     * It makes the upload idempotent: the same session uploaded twice updates
     * the existing session instead of creating a second one.
     */
    sessionId: z.string().trim().min(1).max(64),
    startedAt: z.string().datetime({ offset: true }),
    completedAt: z.string().datetime({ offset: true }),
    durationSeconds: z.number().int().min(0).max(MAX_SESSION_DURATION_SECONDS),
    /** How hard the session felt, from 1 to 10. */
    perceivedExertion: z.number().int().min(1).max(10).optional(),
    exercises: z
      .array(exerciseSessionMetricSchema)
      .min(1)
      .max(MAX_EXERCISES_PER_SESSION),
    device: z.object({
      platform: devicePlatformSchema.default("unknown"),
      processingMode: processingModeSchema.default("unknown"),
    }),
  })
  .superRefine((payload, context) => {
    if (
      new Date(payload.completedAt).getTime() <
      new Date(payload.startedAt).getTime()
    ) {
      context.addIssue({
        code: "custom",
        path: ["completedAt"],
        message: "The session cannot end before it starts.",
      });
    }

    payload.exercises.forEach((exercise, index) => {
      if (exercise.validReps > exercise.detectedReps) {
        context.addIssue({
          code: "custom",
          path: ["exercises", index, "validReps"],
          message:
            "A session cannot contain more valid repetitions than detected repetitions.",
        });
      }
    });
  });

/** The query of `GET /coach/workout-sessions`. */
export const workoutSessionQuerySchema = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "The date must be in the YYYY-MM-DD format.")
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "The date must be in the YYYY-MM-DD format.")
    .optional(),
});

export type ExerciseIdInput = z.infer<typeof exerciseIdSchema>;
export type ExerciseSessionMetricInput = z.infer<
  typeof exerciseSessionMetricSchema
>;
export type WorkoutSessionUploadInput = z.infer<
  typeof workoutSessionUploadSchema
>;
export type WorkoutSessionQueryInput = z.infer<typeof workoutSessionQuerySchema>;

/**
 * The longest message the coach accepts, in characters.
 *
 * The bound keeps one message from filling the whole context of the model and
 * keeps the cost of one answer bounded.
 */
export const MAX_CHAT_MESSAGE_LENGTH = 2000;

/** The number of the messages of a conversation that are sent to the model. */
export const MAX_CHAT_HISTORY_MESSAGES = 12;

/** The body of `POST /coach/chat`. */
export const coachChatMessageSchema = z.object({
  /**
   * The conversation the message belongs to.
   *
   * It is absent when the user starts a new conversation. The server never
   * creates a conversation for another user.
   */
  conversationId: z.string().trim().min(1).max(64).optional(),
  /** The question of the user. */
  message: z
    .string()
    .trim()
    .min(1, "The message cannot be empty.")
    .max(MAX_CHAT_MESSAGE_LENGTH),
  /** The locale the answer is written in. */
  locale: z.enum(["vi", "en"]).default("vi"),
});

/** The query of `GET /coach/chat/conversations`. */
export const coachConversationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export type CoachChatMessageInput = z.infer<typeof coachChatMessageSchema>;
export type CoachConversationQueryInput = z.infer<
  typeof coachConversationQuerySchema
>;
