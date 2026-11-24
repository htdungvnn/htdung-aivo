import { beforeEach, describe, expect, it } from "vitest";
import type { BodyState } from "@aivo/types";
import { copyText } from "@aivo/i18n";
import { workoutSessionUploadSchema } from "@aivo/validation";

import {
  createMemoryBodyRepository,
  createMemoryCoachRepository,
  createMemoryHealthRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
} from "../../../test/fakes/memory";

import { SessionService } from "./session.service";
import { RecommendationService } from "./recommendation.service";
import { CoachError } from "./coach.errors";
import { HealthSnapshotService } from "../health/health-snapshot.service";
import type { FeatureGuard } from "../billing/billing.guard";
import { subscriptionErrors } from "../billing/billing.errors";

/**
 * A valid upload payload.
 */
function payload() {
  return {
    sessionId: "session-1",
    startedAt: "2026-11-13T02:00:00.000Z",
    completedAt: "2026-11-13T02:30:00.000Z",
    durationSeconds: 1800,
    perceivedExertion: 7,
    exercises: [
      {
        exerciseId: "SQUAT" as const,
        sets: 3,
        targetReps: 12,
        detectedReps: 34,
        validReps: 31,
        averageRepDurationMs: 2600,
        averageRangeOfMotion: { minimumAngle: 94, maximumAngle: 168 },
        formIssues: [{ ruleId: "squat_insufficient_depth", count: 3 }],
      },
    ],
    device: { platform: "ios" as const, processingMode: "offline_mediapipe" as const },
  };
}

/**
 * The services of the tests, wired to an in-memory repository.
 */
function createServices() {
  const repository = createMemoryCoachRepository();
  const healthRepository = createMemoryHealthRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const nutritionRepository = createMemoryNutritionRepository();
  const bodyRepository = createMemoryBodyRepository();
  let counter = 0;

  const now = new Date("2026-11-13T03:00:00.000Z");

  const triggers: { userId: string; trigger: string }[] = [];

  return {
    repository,
    healthRepository,
    onboardingRepository,
    triggers,
    sessionService: new SessionService({
      repository,
      now: () => now,
      generateId: () => `id-${(counter += 1)}`,
      healthSnapshot: {
        recomputeQuietly: async (userId, trigger) => {
          triggers.push({ userId, trigger });
        },
      },
    }),
    snapshotService: new HealthSnapshotService({
      repository: healthRepository,
      onboardingRepository,
      nutritionRepository,
      coachRepository: repository,
      bodyRepository,
      now: () => now,
      timeZone: () => "Asia/Ho_Chi_Minh",
    }),
    recommendationService: new RecommendationService({
      repository,
      healthRepository,
      now: () => now,
      generateId: () => `id-${(counter += 1)}`,
    }),
  };
}

/**
 * Give a user a plan with a nutrition target.
 */
async function withPlan(
  services: ReturnType<typeof createServices>,
  userId = "user-1",
) {
  await services.onboardingRepository.createInitialPlan({
    id: `plan-${userId}`,
    userId,
    data: {
      goal: "LOSE_FAT",
      nutrition: {
        dailyCalories: 1800,
        proteinGrams: 130,
        fatGrams: 55,
        carbohydrateGrams: 185,
      },
      training: {
        daysPerWeek: 3,
        sessionMinutes: 45,
        focus: [],
        weeklySplit: [],
      },
      movement: { dailySteps: 8000 },
      generatedAt: "2026-11-13T03:00:00.000Z",
    },
    now: "2026-11-13T03:00:00.000Z",
  });
}

/**
 * The state of the body of a user, computed by the snapshot.
 */
async function bodyStateOf(
  services: ReturnType<typeof createServices>,
  userId = "user-1",
): Promise<BodyState | null> {
  await withPlan(services, userId);
  await services.sessionService.upload(userId, payload());

  const snapshot = await services.snapshotService.recompute(
    userId,
    "WORKOUT_COMPLETED",
  );

  return snapshot?.bodyState ?? null;
}

describe("the workout session upload", () => {
  let services: ReturnType<typeof createServices>;

  beforeEach(() => {
    services = createServices();
  });

  it("stores a valid session", async () => {
    const { session, created } = await services.sessionService.upload(
      "user-1",
      payload(),
    );

    expect(created).toBe(true);
    expect(session.sessionId).toBe("session-1");
    expect(session.summary.totalReps).toBe(34);
    expect(session.summary.validReps).toBe(31);
  });

  it("returns the same session when the same session is uploaded twice", async () => {
    const first = await services.sessionService.upload("user-1", payload());
    const second = await services.sessionService.upload("user-1", payload());

    expect(second.created).toBe(false);
    expect(second.session.id).toBe(first.session.id);
  });

  it("does not duplicate the exercises when the session is uploaded twice", async () => {
    await services.sessionService.upload("user-1", payload());
    await services.sessionService.upload("user-1", payload());

    const sessions = await services.sessionService.list("user-1", null, null);

    expect(sessions).toHaveLength(1);
    expect(sessions[0]!.exercises).toHaveLength(1);
  });

  it("stores the exercises of the session", async () => {
    const { session } = await services.sessionService.upload("user-1", payload());

    expect(session.exercises).toHaveLength(1);
    expect(session.exercises[0]!.exerciseId).toBe("SQUAT");
    expect(session.exercises[0]!.validReps).toBe(31);
    expect(session.exercises[0]!.formIssues).toEqual([
      { ruleId: "squat_insufficient_depth", count: 3 },
    ]);
  });

  it("does not return a session of another user", async () => {
    await services.sessionService.upload("user-1", payload());

    await expect(
      services.sessionService.get("user-2", "session-1"),
    ).rejects.toBeInstanceOf(CoachError);
  });

  it("reports a missing session as not found", async () => {
    await expect(
      services.sessionService.get("user-1", "unknown"),
    ).rejects.toMatchObject({ code: "COACH_SESSION_NOT_FOUND" });
  });

  it("does not return the sessions of another user", async () => {
    await services.sessionService.upload("user-1", payload());

    const sessions = await services.sessionService.list("user-2", null, null);

    expect(sessions).toEqual([]);
  });

  it("derives the completion rate from the repetitions", async () => {
    const { session } = await services.sessionService.upload("user-1", payload());

    expect(session.summary.completionRate).toBeCloseTo(31 / 34, 2);
  });

  it("recomputes the health state right after the session", async () => {
    await services.sessionService.upload("user-1", payload());

    expect(services.triggers).toEqual([
      { userId: "user-1", trigger: "WORKOUT_COMPLETED" },
    ]);
  });

  it("rejects a session that ends before it starts", () => {
    const invalid = payload();
    invalid.completedAt = "2026-11-13T01:00:00.000Z";

    expect(workoutSessionUploadSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects a session with an impossible duration", () => {
    const invalid = payload();
    invalid.durationSeconds = 40 * 60 * 60;

    expect(workoutSessionUploadSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects a session with an impossible joint angle", () => {
    const invalid = payload();
    invalid.exercises[0]!.averageRangeOfMotion = {
      minimumAngle: 400,
      maximumAngle: 168,
    };

    expect(workoutSessionUploadSchema.safeParse(invalid).success).toBe(false);
  });
});

describe("the body state", () => {
  let services: ReturnType<typeof createServices>;

  beforeEach(() => {
    services = createServices();
  });

  it("calculates the state after a session", async () => {
    const state = await bodyStateOf(services);

    expect(state).not.toBeNull();
    // The snapshot knows the load of the session and the nutrition of the
    // day, but not the subjective inputs of the user. The state is therefore
    // good, never excellent.
    expect(["MOSTLY_READY", "MODERATE_RECOVERY_NEEDED"]).toContain(
      state!.readiness,
    );
    expect(state!.readinessScore).toBeGreaterThanOrEqual(45);
    expect(state!.confidence).toBeGreaterThan(0);
  });

  it("lowers the readiness of a user who trained a moment ago", async () => {
    const state = await bodyStateOf(services);

    // The session of the test ended half an hour before the moment of the
    // test, so the recent training lowers the readiness of the user.
    expect(state!.factors).toContain("recent_training");
  });

  it("names the state of the body with a copy descriptor", async () => {
    const state = await bodyStateOf(services);

    // The engine decides which sentence applies, and the client writes the
    // words in the language of the reader.
    expect(typeof state!.message?.key).toBe("string");
    expect(copyText("vi", state!.message).length).toBeGreaterThan(0);
    expect(copyText("en", state!.message).length).toBeGreaterThan(0);
  });

  it("measures the hours since the last session of the user", async () => {
    const state = await bodyStateOf(services);

    // The muscle groups of the session were trained in that session, so the
    // hours since they were trained are the hours since it.
    expect(state!.muscleGroups[0]!.hoursSinceLastSession).not.toBeNull();
    expect(state!.missingInputs).not.toContain("hoursSinceLastSession");
  });

  it("lists the inputs it could not use", async () => {
    const state = await bodyStateOf(services);

    expect(state!.missingInputs).toContain("sleepHours");
    expect(state!.missingInputs).toContain("soreness");
    expect(state!.confidence).toBeLessThan(1);
  });

  it("distributes the load over the muscle groups", async () => {
    const state = await bodyStateOf(services);

    expect(state!.muscleGroups.length).toBeGreaterThan(0);
    expect(state!.muscleGroups[0]!.muscleGroup).toBeDefined();
  });

  it("returns the latest state of the user", async () => {
    await bodyStateOf(services);

    const latest = await services.snapshotService.getLatest("user-1");

    expect(latest).not.toBeNull();
    expect(latest!.bodyState).not.toBeNull();
  });

  it("does not return the state of another user", async () => {
    await bodyStateOf(services);

    const latest = await services.snapshotService.getLatest("user-2");

    expect(latest).toBeNull();
  });

  it("has no state before the first session", async () => {
    await withPlan(services);

    const snapshot = await services.snapshotService.recompute(
      "user-1",
      "MEAL_LOGGED",
    );

    expect(snapshot!.bodyState).toBeNull();
  });
});

describe("the recommendations", () => {
  let services: ReturnType<typeof createServices>;

  beforeEach(() => {
    services = createServices();
  });

  it("recommends without a model", async () => {
    const state = await bodyStateOf(services);

    const result = await services.recommendationService.recommend(
      "user-1",
      "session-1",
      state!,
    );

    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.aiUnavailable).toBe(false);
  });

  it("recommends the latest state of the user without a model", async () => {
    await bodyStateOf(services);

    const result = await services.recommendationService.getLatest("user-1");

    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.aiUnavailable).toBe(false);
  });

  it("reads the recommendations that were stored for the session", async () => {
    const state = await bodyStateOf(services);

    await services.recommendationService.recommend(
      "user-1",
      "session-1",
      state!,
    );

    // The stored rows are the ones the screen shows: they reason about the
    // state of the moment the session was uploaded.
    const stored = await services.recommendationService.getLatest("user-1");

    expect(stored.recommendations.length).toBeGreaterThan(0);

    for (const recommendation of stored.recommendations) {
      expect(recommendation.reason.key.length).toBeGreaterThan(0);
      expect(recommendation.title.key.length).toBeGreaterThan(0);
    }
  });

  it("has no recommendation for a user without a state", async () => {
    const result = await services.recommendationService.getLatest("user-1");

    expect(result.recommendations).toEqual([]);
  });

  it("recommends a light exercise after a heavy lower body session", async () => {
    const state = await bodyStateOf(services);

    const { recommendations } = await services.recommendationService.recommend(
      "user-1",
      "session-1",
      state!,
    );

    const exerciseRecommendations = recommendations.filter(
      (recommendation) => recommendation.type === "EXERCISE",
    );

    for (const recommendation of exerciseRecommendations) {
      const intensity =
        (recommendation.payload as { intensity?: number } | null)?.intensity;

      expect(intensity).toBe(1);
    }
  });

  it("recommends the protein when the target was missed", async () => {
    const state = await bodyStateOf(services);

    const { recommendations } = await services.recommendationService.recommend(
      "user-1",
      "session-1",
      state!,
    );

    expect(
      recommendations.some((recommendation) => recommendation.type === "PROTEIN"),
    ).toBe(true);
  });

  it("gives every recommendation a reason", async () => {
    const state = await bodyStateOf(services);

    const { recommendations } = await services.recommendationService.recommend(
      "user-1",
      "session-1",
      state!,
    );

    for (const recommendation of recommendations) {
      expect(recommendation.reason.key.length).toBeGreaterThan(0);
      expect(recommendation.title.key.length).toBeGreaterThan(0);
    }
  });

  it("does not recommend a session of another user", async () => {
    const state = await bodyStateOf(services);

    await expect(
      services.recommendationService.recommend("user-2", "session-1", state!),
    ).rejects.toMatchObject({ code: "COACH_SESSION_NOT_FOUND" });
  });
});
