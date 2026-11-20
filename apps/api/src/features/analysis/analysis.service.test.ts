import { describe, expect, it } from "vitest";
import type { MealRow, WorkoutExerciseRow, WorkoutSessionRow } from "../../db/types";

import {
  createMemoryBodyRepository,
  createMemoryCoachRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
} from "../../../test/fakes/memory";

import { resolveAnalysisConfig } from "./analysis.config";
import { AnalysisService } from "./analysis.service";

/**
 * The moment the tests consider to be now.
 *
 * It is the evening of the fourteenth of November, so a measurement of the
 * morning of the same day belongs to the period.
 */
const NOW = new Date("2026-11-14T12:00:00.000Z");

/**
 * Build the service and the repositories it reads.
 */
function createService() {
  const bodyRepository = createMemoryBodyRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const nutritionRepository = createMemoryNutritionRepository();
  const coachRepository = createMemoryCoachRepository();

  const service = new AnalysisService({
    bodyRepository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    config: resolveAnalysisConfig({}),
    now: () => NOW,
  });

  return {
    service,
    bodyRepository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
  };
}

/**
 * The request of a period.
 */
function request(overrides: Partial<{ period: string; tz: string }> = {}) {
  return {
    period: (overrides.period ?? "30d") as never,
    from: null,
    to: null,
    timeZone: overrides.tz ?? "Asia/Ho_Chi_Minh",
  };
}

/**
 * A measurement of the weight.
 */
function measurement(
  userId: string,
  measuredAt: string,
  weightKg: number,
) {
  return {
    id: `measurement-${measuredAt}-${weightKg}`,
    userId,
    weightKg,
    bodyFatPercent: null,
    waistCm: null,
    measuredAt,
    now: measuredAt,
  };
}

/**
 * A meal of the diary.
 */
function meal(userId: string, consumedAt: string, calories: number): MealRow {
  return {
    id: `meal-${consumedAt}-${calories}`,
    userId,
    type: "LUNCH",
    consumedAt,
    source: "MANUAL",
    scanId: null,
    photoKey: null,
    mediaType: null,
    aiNutrition: null,
    nutrition: {
      calories,
      protein: 30,
      carbohydrates: 200,
      fat: 40,
      fiber: 5,
    },
    createdAt: consumedAt,
    updatedAt: consumedAt,
  };
}

/**
 * A workout session.
 */
function session(
  userId: string,
  completedAt: string,
  overrides: Partial<WorkoutSessionRow> = {},
): WorkoutSessionRow {
  return {
    id: `session-${completedAt}`,
    userId,
    sessionId: `session-${completedAt}`,
    startedAt: completedAt,
    completedAt,
    durationSeconds: 1800,
    perceivedExertion: 7,
    processingMode: "offline_mediapipe",
    devicePlatform: "ios",
    summary: {
      totalReps: 30,
      validReps: 27,
      durationSeconds: 1800,
      completionRate: 0.9,
      exerciseCount: 1,
    },
    createdAt: completedAt,
    ...overrides,
  };
}

/**
 * The exercise of a session.
 */
function exercise(sessionId: string): WorkoutExerciseRow {
  return {
    id: `exercise-${sessionId}`,
    sessionId,
    exerciseId: "SQUAT",
    sets: 3,
    targetReps: 10,
    detectedReps: 30,
    validReps: 27,
    averageRepDurationMs: 2600,
    minimumAngle: 60,
    maximumAngle: 120,
    formIssues: [],
  };
}

describe("the analysis service", () => {
  it("reads the request of a named period", () => {
    const { service } = createService();

    const parsed = service.parseRequest({ period: "7d" });

    expect(parsed.period).toBe("7d");
    expect(parsed.timeZone).toBe("Asia/Ho_Chi_Minh");
  });

  it("falls back to the default period and the default timezone", () => {
    const { service } = createService();

    const parsed = service.parseRequest({});

    expect(parsed.period).toBe("30d");
    expect(parsed.timeZone).toBe("Asia/Ho_Chi_Minh");
  });

  it("refuses a request that carries both a period and a range", () => {
    const { service } = createService();

    expect(() =>
      service.parseRequest({
        period: "7d",
        from: "2026-11-01",
        to: "2026-11-07",
      }),
    ).toThrow();
  });

  it("refuses an unknown timezone", () => {
    const { service } = createService();

    expect(() => service.parseRequest({ tz: "Middle/Earth" })).toThrow();
  });

  it("reports a missing weight instead of a zero", async () => {
    const { service } = createService();

    const overview = await service.getOverview("user-1", request());

    expect(overview.body.currentWeightKg).toBeNull();
    expect(overview.body.sampleCount).toBe(0);
    expect(overview.body.weightTrend.direction).toBe("insufficient_data");
  });

  it("reports the weight of the user", async () => {
    const { service, bodyRepository } = createService();

    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-13T07:30:00.000Z", 76.4),
    );

    const overview = await service.getOverview("user-1", request());

    expect(overview.body.currentWeightKg).toBe(76.4);
    expect(overview.body.sampleCount).toBe(1);
  });

  it("reads the day of a measurement in the timezone of the user", async () => {
    const { service, bodyRepository } = createService();

    // The moment is half past midnight in Vietnam, so it belongs to the day
    // of the user and not to the day of the server.
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-13T17:30:00.000Z", 76.4),
    );

    const overview = await service.getOverview(
      "user-1",
      request({ period: "7d" }),
    );

    expect(overview.from).toBe("2026-11-08");
    expect(overview.to).toBe("2026-11-14");
    expect(overview.body.weightSeries.points[0]!.timestamp).toBe("2026-11-14");
  });

  it("reads the day of a measurement in the timezone of the server", async () => {
    const { service, bodyRepository } = createService();

    // The same moment belongs to the previous day in UTC, so the timezone of
    // the request decides which day the measurement lands on.
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-13T17:30:00.000Z", 76.4),
    );

    const overview = await service.getOverview(
      "user-1",
      request({ period: "7d", tz: "UTC" }),
    );

    expect(overview.body.weightSeries.points[0]!.timestamp).toBe("2026-11-13");
  });

  it("detects the trend of the weight", async () => {
    const { service, bodyRepository } = createService();

    // The trend compares two equivalent periods, so both of them need
    // samples: the current one and the one before it.
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-03T07:30:00.000Z", 78),
    );
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-05T07:30:00.000Z", 77.5),
    );
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-10T07:30:00.000Z", 77),
    );
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-12T07:30:00.000Z", 76.5),
    );
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-13T07:30:00.000Z", 76),
    );

    const overview = await service.getOverview(
      "user-1",
      request({ period: "7d" }),
    );

    expect(overview.body.weightTrend.direction).toBe("down");
    expect(overview.body.weightChangeKg).toBeCloseTo(-1);
  });

  it("reports no trend without a previous period", async () => {
    const { service, bodyRepository } = createService();

    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-10T07:30:00.000Z", 77),
    );
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-13T07:30:00.000Z", 76),
    );

    const overview = await service.getOverview(
      "user-1",
      request({ period: "7d" }),
    );

    // The engine never invents a direction: without a previous period there
    // is nothing to compare the current one with.
    expect(overview.body.weightTrend.direction).toBe("insufficient_data");
    // The change over the period is still known.
    expect(overview.body.weightChangeKg).toBeCloseTo(-1);
  });

  it("calculates the progress towards the goal", async () => {
    const { service, bodyRepository, onboardingRepository } = createService();

    await onboardingRepository.saveProfile({
      userId: "user-1",
      status: "COMPLETED",
      currentStep: "DONE",
      data: {
        primaryGoal: "LOSE_FAT",
        heightCm: 175,
        weightKg: 80,
        targetWeightKg: 70,
      },
      dismissed: false,
      now: "2026-11-01T00:00:00.000Z",
    });

    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-10T07:30:00.000Z", 75),
    );

    const overview = await service.getOverview(
      "user-1",
      request({ period: "7d" }),
    );

    expect(overview.goal.type).toBe("weight_loss");
    // The user started at 80 and aims for 70, so 75 is half of the way.
    expect(overview.goal.progressPercent).toBeCloseTo(0.5);
    expect(overview.body.bmi).toBeCloseTo(24.49, 1);
  });

  it("keeps the goal progress missing without a start", async () => {
    const { service, onboardingRepository } = createService();

    await onboardingRepository.saveProfile({
      userId: "user-1",
      status: "COMPLETED",
      currentStep: "DONE",
      data: { primaryGoal: "LOSE_FAT", targetWeightKg: 70 },
      dismissed: false,
      now: "2026-11-01T00:00:00.000Z",
    });

    const overview = await service.getOverview(
      "user-1",
      request({ period: "7d" }),
    );

    expect(overview.goal.progressPercent).toBeNull();
  });

  it("measures the adherence against the tracked days", async () => {
    const { service, nutritionRepository, onboardingRepository } =
      createService();

    await onboardingRepository.saveProfile({
      userId: "user-1",
      status: "COMPLETED",
      currentStep: "DONE",
      data: {},
      dismissed: false,
      now: "2026-11-01T00:00:00.000Z",
    });

    await onboardingRepository.createInitialPlan({
      id: "plan-1",
      userId: "user-1",
      data: {
        goal: "MAINTAIN_HEALTH",
        nutrition: {
          dailyCalories: 1900,
          proteinGrams: 110,
          fatGrams: 60,
          carbohydrateGrams: 220,
        },
        training: {
          daysPerWeek: 3,
          sessionMinutes: 45,
          focus: [],
          weeklySplit: [],
        },
        movement: { dailySteps: 8000 },
        generatedAt: "2026-11-01T00:00:00.000Z",
      },
      now: "2026-11-01T00:00:00.000Z",
    });

    await nutritionRepository.saveMeal({
      id: "meal-1",
      userId: "user-1",
      type: "LUNCH",
      consumedAt: "2026-11-12T11:00:00.000Z",
      source: "MANUAL",
      scanId: null,
      nutrition: {
        calories: 1900,
        protein: 120,
        carbohydrates: 200,
        fat: 50,
        fiber: 5,
      },
      foods: [],
      now: "2026-11-12T11:00:00.000Z",
    });

    const overview = await service.getOverview(
      "user-1",
      request({ period: "7d" }),
    );

    // The adherence is measured against the one tracked day, not against the
    // seven days of the period.
    expect(overview.nutrition.trackedDays).toBe(1);
    expect(overview.nutrition.calorieAdherence).toBe(1);
    expect(overview.nutrition.proteinAdherence).toBe(1);
  });

  it("counts the sessions of the period", async () => {
    const { service, coachRepository } = createService();

    const row = session("user-1", "2026-11-12T10:00:00.000Z");

    await coachRepository.createSession({
      id: row.id,
      userId: "user-1",
      sessionId: row.sessionId,
      startedAt: row.startedAt,
      completedAt: row.completedAt,
      durationSeconds: row.durationSeconds,
      perceivedExertion: row.perceivedExertion,
      processingMode: row.processingMode,
      devicePlatform: row.devicePlatform,
      summary: row.summary,
      exercises: [exercise(row.id)],
      now: row.createdAt,
    });

    const overview = await service.getOverview(
      "user-1",
      request({ period: "7d" }),
    );

    expect(overview.workout.completedSessions).toBe(1);
    expect(overview.workout.durationMinutes).toBe(30);
    expect(overview.movement.detectedReps).toBe(30);
    expect(overview.movement.validReps).toBe(27);
  });

  it("reports the recovery without the inputs it could not use", async () => {
    const { service } = createService();

    const overview = await service.getOverview(
      "user-1",
      request({ period: "7d" }),
    );

    expect(overview.recovery.missingInputs.length).toBeGreaterThan(0);
    expect(overview.recovery.state).toBe("insufficient_data");
  });

  it("builds the insights of the period", async () => {
    const { service, bodyRepository } = createService();

    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-03T07:30:00.000Z", 78),
    );
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-05T07:30:00.000Z", 77.5),
    );
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-10T07:30:00.000Z", 77),
    );
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-13T07:30:00.000Z", 76),
    );

    const { insights } = await service.getInsights(
      "user-1",
      request({ period: "7d" }),
    );

    expect(insights.length).toBeGreaterThan(0);
    expect(insights[0]!.evidence.length).toBeGreaterThan(0);
  });

  it("keeps the insights of two users apart", async () => {
    const { service, bodyRepository } = createService();

    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-10T07:30:00.000Z", 77),
    );
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-13T07:30:00.000Z", 76),
    );

    const mine = await service.getOverview("user-1", request({ period: "7d" }));
    const theirs = await service.getOverview(
      "user-2",
      request({ period: "7d" }),
    );

    expect(mine.body.currentWeightKg).toBe(76);
    expect(theirs.body.currentWeightKg).toBeNull();
  });
});
