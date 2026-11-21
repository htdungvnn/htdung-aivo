import { describe, expect, it } from "vitest";

import type { ProgramSlot } from "@aivo/types";

import { addDays } from "./period";
import {
  buildWeeklyFocus,
  buildWeeklyImprovement,
  buildWeeklyInsights,
  buildWeeklyReport,
  buildWeeklyScore,
  countDaysReachingProteinTarget,
  countDaysWithinCalorieTarget,
  previousWeekRange,
  resolveWeekRange,
  weeklyReportWeekdays,
  type WeeklyNutritionDay,
  type WeeklyReportEngineInput,
  type WeeklySessionInput,
} from "./weekly-report";
/**
 * The inputs of a week with data.
 */
function input(
  overrides: Partial<WeeklyReportEngineInput> = {},
): WeeklyReportEngineInput {
  return {
    periodStart: "2026-11-09",
    periodEnd: "2026-11-15",
    hasBaseline: true,
    sessions: [],
    previousSessions: [],
    plannedSessions: 4,
    nutritionDays: [],
    mealPhotos: [],
    previousNutritionDays: [],
    targetCalories: 2000,
    targetProteinGrams: 140,
    missionDays: [],
    previousMissionDays: [],
    currentStreak: 12,
    longestStreak: 24,
    goalType: "weight_loss",
    goalStartWeightKg: 75,
    goalTargetWeightKg: 68,
    currentWeightKg: 70.9,
    weekAverageWeightKg: 71.2,
    previousWeekAverageWeightKg: 71.6,
    weekStartWeightKg: 71.4,
    bodyMeasurements: [],
    activityTracked: false,
    steps: null,
    dailyStepTarget: null,
    activeMinutes: null,
    activeCalories: null,
    recoveryState: "mostly_ready",
    averageSleepMinutes: 432,
    sleepTargetMinutes: 450,
    recoveryMissingInputs: [],
    ...overrides,
  };
}

/**
 * A session of a day.
 */
function session(
  date: string,
  overrides: Partial<WeeklySessionInput> = {},
): WeeklySessionInput {
  return {
    date,
    durationSeconds: 3600,
    load: 100,
    muscleLoad: [{ muscleGroup: "CHEST", load: 60 }],
    ...overrides,
  };
}

/**
 * A day of nutrition.
 */
function nutritionDay(
  date: string,
  overrides: Partial<WeeklyNutritionDay> = {},
): WeeklyNutritionDay {
  return {
    date,
    calories: 2000,
    proteinGrams: 140,
    ...overrides,
  };
}

describe("the range of the week", () => {
  it("starts the week on a Monday", () => {
    const range = resolveWeekRange("2026-11-14");

    expect(range.from).toBe("2026-11-09");
    expect(range.to).toBe("2026-11-15");
  });

  it("keeps a Sunday inside the week it belongs to", () => {
    const range = resolveWeekRange("2026-11-15");

    expect(range.from).toBe("2026-11-09");
  });

  it("compares with the equivalent week before", () => {
    const previous = previousWeekRange({
      from: "2026-11-09",
      to: "2026-11-15",
    });

    expect(previous.from).toBe("2026-11-02");
    expect(previous.to).toBe("2026-11-08");
  });

  it("enumerates the seven days of the week", () => {
    const days = weeklyReportWeekdays({
      from: "2026-11-09",
      to: "2026-11-15",
    });

    expect(days).toHaveLength(7);
    expect(days[0]).toBe("2026-11-09");
    expect(days[6]).toBe("2026-11-15");
  });
});

describe("the nutrition of the week", () => {
  it("counts the days that stayed inside the calorie band", () => {
    const days = [
      nutritionDay("2026-11-09", { calories: 2000 }),
      nutritionDay("2026-11-10", { calories: 2400 }),
      nutritionDay("2026-11-11", { calories: 1950 }),
    ];

    expect(countDaysWithinCalorieTarget(days, 2000)).toBe(2);
  });

  it("counts no day without a target", () => {
    expect(countDaysWithinCalorieTarget([nutritionDay("2026-11-09")], null)).toBe(
      null,
    );
  });

  it("counts the days that reached the protein target", () => {
    const days = [
      nutritionDay("2026-11-09", { proteinGrams: 140 }),
      nutritionDay("2026-11-10", { proteinGrams: 100 }),
    ];

    expect(countDaysReachingProteinTarget(days, 140)).toBe(1);
  });
});

describe("the report of a week", () => {
  it("keeps a missing metric missing instead of reporting a zero", () => {
    const report = buildWeeklyReport(input());

    const steps = report.overview.find(
      (metric) => metric.id === "activity.steps",
    );

    expect(steps?.value).toBe(null);
    expect(steps?.state).toBe("NO_DATA");
  });

  it("reports the nutrition as missing when no day was logged", () => {
    const report = buildWeeklyReport(input());

    const calories = report.overview.find(
      (metric) => metric.id === "nutrition.calories",
    );

    expect(calories?.value).toBe(null);
    expect(calories?.state).toBe("NO_DATA");
  });

  it("reports the number of sessions of the week", () => {
    const report = buildWeeklyReport(
      input({
        sessions: [
          session("2026-11-09"),
          session("2026-11-11"),
          session("2026-11-13"),
          session("2026-11-14"),
        ],
      }),
    );

    expect(report.workout.completedSessions).toBe(4);
    expect(report.workout.completionRate).toBe(1);
    expect(report.workout.durationMinutes).toBe(240);
    expect(report.workout.missedSessions).toBe(0);
  });

  it("compares with the week before", () => {
    const report = buildWeeklyReport(
      input({
        sessions: [session("2026-11-09"), session("2026-11-11")],
        previousSessions: [session("2026-11-02")],
      }),
    );

    const sessions = report.overview.find(
      (metric) => metric.id === "workout.sessions",
    );

    expect(sessions?.comparison?.previous).toBe(1);
    expect(sessions?.comparison?.direction).toBe("up");
  });

  it("shows no comparison for the first report of a user", () => {
    const report = buildWeeklyReport(
      input({
        hasBaseline: false,
        sessions: [session("2026-11-09")],
        previousSessions: [session("2026-11-02")],
      }),
    );

    const sessions = report.overview.find(
      (metric) => metric.id === "workout.sessions",
    );

    expect(sessions?.comparison).toBe(null);
    expect(report.trends).toHaveLength(0);
  });

  it("counts the missions and the perfect days of the week", () => {
    const report = buildWeeklyReport(
      input({
        missionDays: [
          {
            date: "2026-11-09",
            completedMissions: 5,
            totalMissions: 5,
            perfectDay: true,
            earnedXp: 90,
          },
          {
            date: "2026-11-10",
            completedMissions: 4,
            totalMissions: 5,
            perfectDay: false,
            earnedXp: 70,
          },
        ],
      }),
    );

    expect(report.missions.completedMissions).toBe(9);
    expect(report.missions.totalMissions).toBe(10);
    expect(report.missions.perfectDays).toBe(1);
    expect(report.missions.earnedXp).toBe(160);
  });

  it("calculates the progress towards the goal", () => {
    const report = buildWeeklyReport(input());

    expect(report.goal.progressPercent).toBeCloseTo(4.1 / 7, 5);
  });

  it("never reports a progress towards a goal that has no span", () => {
    const report = buildWeeklyReport(
      input({ goalStartWeightKg: 70, goalTargetWeightKg: 70 }),
    );

    expect(report.goal.progressPercent).toBe(null);
  });
});

describe("the insights of the week", () => {
  it("does not compare with a week that does not exist", () => {
    const insights = buildWeeklyInsights(
      input({
        hasBaseline: false,
        sessions: [session("2026-11-09")],
        previousSessions: [session("2026-11-02")],
      }),
      buildWeeklyReport(input()).workout,
      buildWeeklyReport(input()).nutrition,
      buildWeeklyReport(input()).missions,
      buildWeeklyReport(input()).goal,
    );

    expect(
      insights.some((insight) => insight.kind === "TRAINING"),
    ).toBe(false);
  });

  it("puts a recovery issue first", () => {
    const insights = buildWeeklyInsights(
      input({ recoveryState: "recovery_recommended" }),
      buildWeeklyReport(input()).workout,
      buildWeeklyReport(input()).nutrition,
      buildWeeklyReport(input()).missions,
      buildWeeklyReport(input()).goal,
    );

    expect(insights[0]?.kind).toBe("RECOVERY");
  });
});

describe("the improvement area of the week", () => {
  it("names exactly one area", () => {
    const report = buildWeeklyReport(
      input({
        nutritionDays: [nutritionDay("2026-11-09", { proteinGrams: 100 })],
        sessions: [],
        missionDays: [],
      }),
    );

    expect(report.content.improvementArea?.kind).toBe("NUTRITION");
    expect(report.content.improvementArea?.gap).toBe(40);
  });

  it("has no area when the week met everything", () => {
    const report = buildWeeklyReport(
      input({
        nutritionDays: [nutritionDay("2026-11-09")],
        sessions: [
          session("2026-11-09"),
          session("2026-11-10"),
          session("2026-11-11"),
          session("2026-11-12"),
        ],
        missionDays: [],
      }),
    );

    expect(report.content.improvementArea).toBe(null);
  });
});

describe("the achievement of the week", () => {
  it("celebrates a week where every planned workout was done", () => {
    const report = buildWeeklyReport(
      input({
        sessions: [
          session("2026-11-09"),
          session("2026-11-10"),
          session("2026-11-11"),
          session("2026-11-12"),
        ],
      }),
    );

    expect(report.content.highlight?.kind).toBe("ALL_WORKOUTS");
  });

  it("falls back to what the user did instead of inventing an achievement", () => {
    const report = buildWeeklyReport(
      input({ sessions: [session("2026-11-09")], plannedSessions: 4 }),
    );

    expect(report.content.highlight?.kind).toBe("WORKOUTS");
  });

  it("has no achievement in an empty week", () => {
    const report = buildWeeklyReport(input({ sessions: [] }));

    expect(report.content.highlight).toBe(null);
  });
});

describe("the focus of the next week", () => {
  it("offers at most four targets", () => {
    const focus = buildWeeklyFocus(
      input(),
      buildWeeklyReport(input()).workout,
      buildWeeklyReport(input()).nutrition,
    );

    expect(focus.length).toBeLessThanOrEqual(4);
    expect(focus.some((target) => target.kind === "WORKOUT")).toBe(true);
    expect(focus.some((target) => target.kind === "MISSIONS")).toBe(true);
  });
});

describe("the consistency score of the week", () => {
  it("has no score when nothing was calculated", () => {
    const score = buildWeeklyScore(
      buildWeeklyReport(
        input({
          sessions: [],
          plannedSessions: null,
        }),
      ).workout,
      buildWeeklyReport(input({ nutritionDays: [] })).nutrition,
      buildWeeklyReport(input()).missions,
      buildWeeklyReport(input()).activity,
      buildWeeklyReport(input({ averageSleepMinutes: null })).recovery,
    );

    expect(score.score).toBe(null);
  });

  it("leaves a missing component out instead of lowering the score", () => {
    const score = buildWeeklyScore(
      buildWeeklyReport(
        input({
          sessions: [session("2026-11-09")],
          plannedSessions: 1,
        }),
      ).workout,
      buildWeeklyReport(input({ nutritionDays: [] })).nutrition,
      buildWeeklyReport(input()).missions,
      buildWeeklyReport(input()).activity,
      buildWeeklyReport(input({ averageSleepMinutes: null })).recovery,
    );

    expect(score.score).toBe(100);
  });
});

describe("the depth of the report", () => {
  it("keeps the whole report when no depth is given", () => {
    const report = buildWeeklyReport(
      input({
        sessions: [session("2026-11-09")],
        plannedSessions: 1,
        nutritionDays: [nutritionDay("2026-11-09")],
      }),
    );

    expect(report.content.insights.length).toBeGreaterThan(0);
    expect(report.content.highlight).not.toBe(null);
    expect(report.content.nextWeekFocus.length).toBeGreaterThan(0);
  });

  it("keeps the summary of the week in the basic depth", () => {
    const report = buildWeeklyReport(
      input({
        depth: "BASIC",
        sessions: [session("2026-11-09")],
        plannedSessions: 1,
        nutritionDays: [nutritionDay("2026-11-09")],
      }),
    );

    // The headline, the summary, the overview and the score stay: the Free
    // plan keeps a weekly report.
    expect(report.content.headline.key.length).toBeGreaterThan(0);
    expect(report.overview.length).toBeGreaterThan(0);
    expect(report.score.score).not.toBe(null);
  });

  it("leaves out the numbers of the paid plan in the basic depth", () => {
    const report = buildWeeklyReport(
      input({
        depth: "BASIC",
        sessions: [session("2026-11-09")],
        plannedSessions: 1,
        nutritionDays: [nutritionDay("2026-11-09")],
      }),
    );

    expect(report.content.insights).toEqual([]);
    expect(report.content.highlight).toBe(null);
    expect(report.content.improvementArea).toBe(null);
    expect(report.content.nextWeekFocus).toEqual([]);
  });

  it("is decided by the server and never by the client", () => {
    const full = buildWeeklyReport(input());
    const basic = buildWeeklyReport(input({ depth: "BASIC" }));

    expect(full.content.insights.length).toBeGreaterThan(0);
    expect(basic.content.insights).toHaveLength(0);
  });
});

describe("the progression of the week", () => {
  const slots: ProgramSlot[] = [
    {
      pattern: "SQUAT",
      exerciseId: "SQUAT",
      sets: 3,
      reps: 10,
      holdSeconds: null,
      targetDifficulty: 30,
    },
  ];

  it("asks for one more repetition when the target was reached", () => {
    const report = buildWeeklyReport(
      input({
        programSlots: slots,
        slotOutcomes: [{ exerciseId: "SQUAT", sets: 3, validReps: 10 }],
      }),
    );

    expect(report.workout.progression).toHaveLength(1);
    expect(report.workout.progression[0]?.decision).toBe("PROGRESSED");
    expect(report.workout.progression[0]?.reps).toBe(11);
  });

  it("asks for less when the target was missed", () => {
    const report = buildWeeklyReport(
      input({
        programSlots: slots,
        slotOutcomes: [{ exerciseId: "SQUAT", sets: 3, validReps: 4 }],
      }),
    );

    expect(report.workout.progression[0]?.decision).toBe("REDUCED");
    expect(report.workout.progression[0]?.reps).toBe(9);
  });

  it("is empty without a program", () => {
    const report = buildWeeklyReport(input());

    expect(report.workout.progression).toEqual([]);
  });

  it("stays out of the basic depth", () => {
    const report = buildWeeklyReport(
      input({
        depth: "BASIC",
        programSlots: slots,
        slotOutcomes: [{ exerciseId: "SQUAT", sets: 3, validReps: 10 }],
      }),
    );

    expect(report.workout.progression).toEqual([]);
  });
});

describe("the load of the week", () => {
  it("is missing without a history of training", () => {
    const report = buildWeeklyReport(input());

    expect(report.workout.load).toBe(null);
  });

  it("carries the workload ratio of the training days", () => {
    const loadDays = Array.from({ length: 29 }, (_, index) => ({
      date: addDays("2026-10-18", index),
      load: 100,
    }));

    const report = buildWeeklyReport(input({ loadDays }));

    expect(report.workout.load).not.toBe(null);
    expect(report.workout.load?.acwr).not.toBe(null);
  });

  it("stays out of the basic depth", () => {
    const loadDays = Array.from({ length: 29 }, (_, index) => ({
      date: addDays("2026-10-18", index),
      load: 100,
    }));

    const report = buildWeeklyReport(input({ depth: "BASIC", loadDays }));

    expect(report.workout.load).toBe(null);
  });
});
