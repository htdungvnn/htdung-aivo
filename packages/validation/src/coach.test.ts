import { describe, expect, it } from "vitest";

import {
  MAX_REPS_PER_EXERCISE,
  MAX_SESSION_DURATION_SECONDS,
  workoutSessionQuerySchema,
  workoutSessionUploadSchema,
} from "./coach";

/**
 * A valid payload the tests mutate to describe an invalid one.
 */
function validPayload() {
  return {
    sessionId: "session_123",
    startedAt: "2026-11-13T02:00:00.000Z",
    completedAt: "2026-11-13T02:30:00.000Z",
    durationSeconds: 1800,
    perceivedExertion: 7,
    exercises: [
      {
        exerciseId: "SQUAT",
        sets: 3,
        targetReps: 12,
        detectedReps: 34,
        validReps: 31,
        averageRepDurationMs: 2600,
        averageRangeOfMotion: {
          minimumAngle: 94,
          maximumAngle: 168,
        },
        formIssues: [{ ruleId: "squat_insufficient_depth", count: 3 }],
      },
    ],
    device: {
      platform: "ios",
      processingMode: "offline_mediapipe",
    },
  };
}

describe("the workout session upload", () => {
  it("accepts a valid session", () => {
    const parsed = workoutSessionUploadSchema.safeParse(validPayload());

    expect(parsed.success).toBe(true);
  });

  it("accepts a session without the optional fields", () => {
    const payload = validPayload();
    delete (payload as { perceivedExertion?: number }).perceivedExertion;

    const parsed = workoutSessionUploadSchema.safeParse(payload);

    expect(parsed.success).toBe(true);
  });

  it("rejects a session longer than the maximum", () => {
    const payload = validPayload();
    payload.durationSeconds = MAX_SESSION_DURATION_SECONDS + 1;

    expect(workoutSessionUploadSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects a negative duration", () => {
    const payload = validPayload();
    payload.durationSeconds = -1;

    expect(workoutSessionUploadSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects more repetitions than the maximum", () => {
    const payload = validPayload();
    payload.exercises[0]!.detectedReps = MAX_REPS_PER_EXERCISE + 1;

    expect(workoutSessionUploadSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects more valid repetitions than detected repetitions", () => {
    const payload = validPayload();
    payload.exercises[0]!.validReps = payload.exercises[0]!.detectedReps + 1;

    expect(workoutSessionUploadSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects a joint angle above the physical range", () => {
    const payload = validPayload();
    payload.exercises[0]!.averageRangeOfMotion = {
      minimumAngle: 400,
      maximumAngle: 168,
    };

    expect(workoutSessionUploadSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects an unknown exercise", () => {
    const payload = validPayload();
    (payload.exercises[0] as { exerciseId: string }).exerciseId = "DEADLIFT";

    expect(workoutSessionUploadSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects a session without an exercise", () => {
    const payload = validPayload();
    payload.exercises = [];

    expect(workoutSessionUploadSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects a perceived exertion outside 1 to 10", () => {
    const payload = validPayload();
    payload.perceivedExertion = 11;

    expect(workoutSessionUploadSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects a session without an id", () => {
    const payload = validPayload();
    payload.sessionId = "";

    expect(workoutSessionUploadSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects a session whose end is before its start", () => {
    const payload = validPayload();
    payload.completedAt = "2026-11-13T01:00:00.000Z";

    expect(workoutSessionUploadSchema.safeParse(payload).success).toBe(false);
  });
});

describe("the workout session query", () => {
  it("accepts a date range", () => {
    const parsed = workoutSessionQuerySchema.safeParse({
      from: "2026-11-01",
      to: "2026-11-13",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects a date that is not in the YYYY-MM-DD format", () => {
    expect(
      workoutSessionQuerySchema.safeParse({ from: "01/11/2026" }).success,
    ).toBe(false);
  });
});
