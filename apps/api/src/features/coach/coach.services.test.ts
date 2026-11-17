import { beforeEach, describe, expect, it } from "vitest";
import { workoutSessionUploadSchema } from "@aivo/validation";

import { createMemoryCoachRepository } from "../../../test/fakes/memory";

import { SessionService } from "./session.service";
import { BodyStateService } from "./body-state.service";
import { RecommendationService } from "./recommendation.service";
import { CoachError } from "./coach.errors";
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
  let counter = 0;

  const now = new Date("2026-11-13T03:00:00.000Z");

  return {
    repository,
    sessionService: new SessionService({
      repository,
      now: () => now,
      generateId: () => `id-${(counter += 1)}`,
    }),
    bodyStateService: new BodyStateService({
      repository,
      now: () => now,
      generateId: () => `id-${(counter += 1)}`,
    }),
    recommendationService: new RecommendationService({
      repository,
      aiProvider: null,
      now: () => now,
      generateId: () => `id-${(counter += 1)}`,
    }),
  };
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
    await services.sessionService.upload("user-1", payload());

    const state = await services.bodyStateService.calculate(
      "user-1",
      "session-1",
      {
        sleepHours: 8,
        soreness: 1,
        energy: 9,
        caloriesRemaining: 300,
        proteinRemainingGrams: 0,
        hoursSinceLastSession: 96,
      },
    );

    expect(state.readiness).toBe("READY");
    expect(state.readinessScore).toBeGreaterThanOrEqual(80);
    expect(state.confidence).toBeGreaterThan(0);
  });

  it("lists the inputs it could not use", async () => {
    await services.sessionService.upload("user-1", payload());

    const state = await services.bodyStateService.calculate(
      "user-1",
      "session-1",
      {
        sleepHours: null,
        soreness: null,
        energy: null,
        caloriesRemaining: null,
        proteinRemainingGrams: null,
        hoursSinceLastSession: null,
      },
    );

    expect(state.missingInputs).toContain("sleepHours");
    expect(state.missingInputs).toContain("soreness");
    expect(state.confidence).toBeLessThan(1);
  });

  it("distributes the load over the muscle groups", async () => {
    await services.sessionService.upload("user-1", payload());

    const state = await services.bodyStateService.calculate(
      "user-1",
      "session-1",
      {
        sleepHours: 8,
        soreness: 1,
        energy: 9,
        caloriesRemaining: 300,
        proteinRemainingGrams: 0,
        hoursSinceLastSession: 96,
      },
    );

    expect(state.muscleGroups.length).toBeGreaterThan(0);
    expect(state.muscleGroups[0]!.muscleGroup).toBeDefined();
  });

  it("returns the latest state of the user", async () => {
    await services.sessionService.upload("user-1", payload());

    await services.bodyStateService.calculate("user-1", "session-1", {
      sleepHours: 8,
      soreness: 1,
      energy: 9,
      caloriesRemaining: 300,
      proteinRemainingGrams: 0,
      hoursSinceLastSession: 96,
    });

    const latest = await services.bodyStateService.getLatest("user-1");

    expect(latest).not.toBeNull();
  });

  it("does not return the state of another user", async () => {
    await services.sessionService.upload("user-1", payload());

    await services.bodyStateService.calculate("user-1", "session-1", {
      sleepHours: 8,
      soreness: 1,
      energy: 9,
      caloriesRemaining: 300,
      proteinRemainingGrams: 0,
      hoursSinceLastSession: 96,
    });

    const latest = await services.bodyStateService.getLatest("user-2");

    expect(latest).toBeNull();
  });
});

describe("the recommendations", () => {
  let services: ReturnType<typeof createServices>;

  beforeEach(() => {
    services = createServices();
  });

  it("keeps the recommendations of the engine when the quota of the coach is exhausted", async () => {
    // The explanation of the coach is optional. The Free plan carries ten a
    // week; once they are used, the refused reservation used to escape the
    // explanation and fail the request, although the recommendations were
    // already stored.
    const repository = createMemoryCoachRepository();
    let counter = 0;
    const now = new Date("2026-11-13T03:00:00.000Z");
    const generateId = () => `id-${(counter += 1)}`;

    const sessionService = new SessionService({ repository, now: () => now, generateId });
    const bodyStateService = new BodyStateService({ repository, now: () => now, generateId });
    const recommendationService = new RecommendationService({
      repository,
      aiProvider: { summarize: async () => ({ summary: "unused" }) } as never,
      guard: {
        reserve: async () => {
          throw subscriptionErrors.quotaExceeded("AI_COACH");
        },
      } as unknown as FeatureGuard,
      now: () => now,
      generateId,
    });

    await sessionService.upload("user-1", payload());
    const state = await bodyStateService.calculate("user-1", "session-1", {
      sleepHours: 8,
      soreness: 1,
      energy: 9,
      caloriesRemaining: 300,
      proteinRemainingGrams: 60,
      hoursSinceLastSession: 96,
    });

    const result = await recommendationService.recommend("user-1", "session-1", state);

    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.aiUnavailable).toBe(true);
  });

  it("recommends a light exercise after a heavy lower body session", async () => {
    await services.sessionService.upload("user-1", payload());

    const state = await services.bodyStateService.calculate(
      "user-1",
      "session-1",
      {
        sleepHours: 4,
        soreness: 8,
        energy: 4,
        caloriesRemaining: -400,
        proteinRemainingGrams: 60,
        hoursSinceLastSession: 12,
      },
    );

    const { recommendations } = await services.recommendationService.recommend(
      "user-1",
      "session-1",
      state,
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
    await services.sessionService.upload("user-1", payload());

    const state = await services.bodyStateService.calculate(
      "user-1",
      "session-1",
      {
        sleepHours: 8,
        soreness: 1,
        energy: 9,
        caloriesRemaining: 300,
        proteinRemainingGrams: 60,
        hoursSinceLastSession: 96,
      },
    );

    const { recommendations } = await services.recommendationService.recommend(
      "user-1",
      "session-1",
      state,
    );

    expect(
      recommendations.some((recommendation) => recommendation.type === "PROTEIN"),
    ).toBe(true);
  });

  it("still answers when the AI is unavailable", async () => {
    await services.sessionService.upload("user-1", payload());

    const state = await services.bodyStateService.calculate(
      "user-1",
      "session-1",
      {
        sleepHours: 8,
        soreness: 1,
        energy: 9,
        caloriesRemaining: 300,
        proteinRemainingGrams: 0,
        hoursSinceLastSession: 96,
      },
    );

    const { recommendations, aiUnavailable } =
      await services.recommendationService.recommend(
        "user-1",
        "session-1",
        state,
      );

    expect(aiUnavailable).toBe(true);
    expect(recommendations.length).toBeGreaterThan(0);
  });

  it("gives every recommendation a reason", async () => {
    await services.sessionService.upload("user-1", payload());

    const state = await services.bodyStateService.calculate(
      "user-1",
      "session-1",
      {
        sleepHours: 8,
        soreness: 1,
        energy: 9,
        caloriesRemaining: 300,
        proteinRemainingGrams: 0,
        hoursSinceLastSession: 96,
      },
    );

    const { recommendations } = await services.recommendationService.recommend(
      "user-1",
      "session-1",
      state,
    );

    for (const recommendation of recommendations) {
      expect(recommendation.reason.length).toBeGreaterThan(0);
      expect(recommendation.title.length).toBeGreaterThan(0);
    }
  });

  it("does not recommend a session of another user", async () => {
    await services.sessionService.upload("user-1", payload());

    const state = await services.bodyStateService.calculate(
      "user-1",
      "session-1",
      {
        sleepHours: 8,
        soreness: 1,
        energy: 9,
        caloriesRemaining: 300,
        proteinRemainingGrams: 0,
        hoursSinceLastSession: 96,
      },
    );

    await expect(
      services.recommendationService.recommend("user-2", "session-1", state),
    ).rejects.toMatchObject({ code: "COACH_SESSION_NOT_FOUND" });
  });
});
