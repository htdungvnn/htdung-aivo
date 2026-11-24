import { describe, expect, it } from "vitest";
import type { MealRow, WorkoutExerciseRow, WorkoutSessionRow } from "../../db/types";

import {
  createMemoryBodyRepository,
  createMemoryCoachRepository,
  createMemoryMissionRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
  createMemoryScheduleRepository,
} from "../../../test/fakes/memory";

import { resolveDashboardConfig } from "./dashboard.config";
import { DashboardService } from "./dashboard.service";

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
  const missionRepository = createMemoryMissionRepository();
  const scheduleRepository = createMemoryScheduleRepository();

  const service = new DashboardService({
    bodyRepository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    missionRepository,
    scheduleRepository,
    config: resolveDashboardConfig({}),
    now: () => NOW,
  });

  return {
    service,
    bodyRepository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    missionRepository,
    scheduleRepository,
  };
}

/**
 * The request of a period.
 */
function request(overrides: Partial<{ period: string; tz: string }> = {}) {
  return {
    period: (overrides.period ?? "30d") as never,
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

describe("the dashboard service", () => {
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

  it("refuses a period the MVP does not offer", () => {
    const { service } = createService();

    expect(() => service.parseRequest({ period: "42d" })).toThrow();
  });

  it("refuses an unknown timezone", () => {
    const { service } = createService();

    expect(() => service.parseRequest({ tz: "Middle/Earth" })).toThrow();
  });

  it("answers with an empty dashboard for an empty account", async () => {
    const { service } = createService();

    const dashboard = await service.getDashboard("user-1", request());

    expect(dashboard.state).toBe("empty");
    expect(dashboard.widgets.body).toBe("empty");
    // A missing value is never a zero.
    expect(dashboard.body.currentValue).toBeNull();
    expect(dashboard.today.calories.consumedCalories).toBeNull();
    expect(dashboard.score.score).toBeNull();
  });

  it("reports the weight of the user", async () => {
    const { service, bodyRepository } = createService();

    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-13T07:30:00.000Z", 76.4),
    );

    const dashboard = await service.getDashboard("user-1", request());

    expect(dashboard.body.currentValue).toBe(76.4);
    expect(dashboard.body.metric).toBe("weight");
    expect(dashboard.body.sampleCount).toBe(1);
  });

  it("never reports a number of steps while no source is connected", async () => {
    const { service } = createService();

    const dashboard = await service.getDashboard("user-1", request());

    expect(dashboard.today.activity.steps).toBeNull();
    expect(dashboard.today.activity.stepsTracked).toBe(false);
    expect(dashboard.today.activity.state).toBe("empty");
    expect(dashboard.activity.stepsToday).toBeNull();
  });

  it("reports the step goal of the plan", async () => {
    const { service, onboardingRepository } = createService();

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

    const dashboard = await service.getDashboard("user-1", request());

    expect(dashboard.today.activity.stepGoal).toBe(8000);
    expect(dashboard.today.activity.steps).toBeNull();
  });

  it("reports the meals of the day", async () => {
    const { service, nutritionRepository } = createService();

    await nutritionRepository.saveMeal({
      id: "meal-1",
      userId: "user-1",
      type: "LUNCH",
      consumedAt: "2026-11-14T04:00:00.000Z",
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
      now: "2026-11-14T04:00:00.000Z",
    });

    const dashboard = await service.getDashboard("user-1", request());

    expect(dashboard.today.calories.consumedCalories).toBe(1900);
    expect(dashboard.today.calories.state).toBe("ready");
    expect(dashboard.today.nutrition.macros[0]?.consumed).toBe(120);
  });

  it("reports the sessions of the week", async () => {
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

    const dashboard = await service.getDashboard("user-1", request());

    expect(dashboard.workout.sessionsThisWeek).toBe(1);
    expect(dashboard.workout.minutesThisWeek).toBe(30);
    expect(dashboard.today.workout.sessions).toBe(0);
  });

  it("builds a brief that states what the data shows", async () => {
    const { service, bodyRepository } = createService();

    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-10T07:30:00.000Z", 77),
    );
    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-13T07:30:00.000Z", 76),
    );

    const dashboard = await service.getDashboard(
      "user-1",
      request({ period: "7d" }),
    );

    expect(dashboard.brief.length).toBeGreaterThan(0);
    expect(dashboard.brief[0]?.kind).toBeDefined();
  });

  it("always proposes a next action", async () => {
    const { service } = createService();

    const dashboard = await service.getDashboard("user-1", request());

    expect(dashboard.recommendations.length).toBeGreaterThan(0);
    expect(
      dashboard.recommendations.some((action) => action.kind === "ask_coach"),
    ).toBe(true);
  });

  it("proposes nothing when the day carries no plan at all", async () => {
    const { service } = createService();

    const dashboard = await service.getDashboard("user-1", request());

    // An account with no mission and no activity has nothing to propose.
    // The engine says so instead of inventing a task, and the screen
    // shows that the day carries no plan.
    expect(dashboard.nextAction).toBeNull();
  });

  it("proposes a meal when the day carries an activity but no meal", async () => {
    const { service, scheduleRepository } = createService();

    await scheduleRepository.saveItems([
      {
        id: "item-1",
        userId: "user-1",
        date: "2026-11-14",
        type: "WALK",
        titleKey: null,
        title: "Walk",
        description: null,
        startTime: "18:00",
        endTime: "18:30",
        durationMinutes: 30,
        priority: "NORMAL",
        status: "COMPLETED",
        source: "USER",
        relatedEntityId: null,
        isLocked: false,
        reason: null,
        explanation: null,
        metadata: null,
        now: NOW.toISOString(),
      },
    ]);

    const dashboard = await service.getDashboard("user-1", request());

    // The day carries an activity but no meal at all: the food is what
    // the user still has to do.
    expect(dashboard.nextAction?.kind).toBe("log_meal");
    expect(dashboard.nextAction?.href).toBe("/plan/nutrition");
  });

  it("keeps the dashboard of two users apart", async () => {
    const { service, bodyRepository } = createService();

    await bodyRepository.createMeasurement(
      measurement("user-1", "2026-11-13T07:30:00.000Z", 76),
    );

    const mine = await service.getDashboard("user-1", request());
    const theirs = await service.getDashboard("user-2", request());

    expect(mine.body.currentValue).toBe(76);
    expect(theirs.body.currentValue).toBeNull();
  });

  it("keeps a missing goal progress missing", async () => {
    const { service } = createService();

    const dashboard = await service.getDashboard("user-1", request());

    expect(dashboard.goal.progressPercent).toBeNull();
    expect(dashboard.goal.type).toBe("unknown");
  });
});
