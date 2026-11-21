import { describe, expect, it } from "vitest";

import type { ChartSeries } from "@aivo/types";

import {
  buildActivityCard,
  buildBrief,
  buildCaloriesCard,
  buildComparison,
  buildDashboard,
  buildMacro,
  buildNutritionCard,
  buildRecommendations,
  buildScore,
  buildWidgetStates,
  calculateProgress,
  type DashboardEngineInput,
} from "./dashboard";

function series(id: string, values: (number | null)[]): ChartSeries {
  return {
    id,
    labelKey: id,
    unit: "kg",
    points: values.map((value, index) => ({
      timestamp: `2026-11-${String(index + 1).padStart(2, "0")}`,
      value,
    })),
  };
}

function makeInput(
  overrides: Partial<DashboardEngineInput> = {},
): DashboardEngineInput {
  return {
    date: "2026-11-14",
    currentWeightKg: 72,
    previousWeightKg: 72.5,
    targetWeightKg: 68,
    goalType: "weight_loss",
    goalProgressPercent: 0.4,
    heightCm: 175,
    weightSeries: series("weight", [72.5, 72.4, 72.2, 72]),
    weightMovingAverageSeries: series("weight.ma", [72.5, 72.45, 72.3, 72.2]),
    bmiSeries: series("bmi", [23.6, 23.5, 23.4, 23.5]),
    weightChangeKg: -0.5,
    weightChangePercent: -0.7,
    weightTrend: "down",
    sampleCount: 4,
    dataCompleteness: 1,
    bodyConfidence: "medium",
    stepGoal: 8000,
    stepsTracked: false,
    stepsToday: null,
    stepsYesterday: null,
    consumedCaloriesToday: 1800,
    consumedCaloriesYesterday: 2000,
    calorieTarget: 2200,
    proteinToday: 60,
    proteinTarget: 120,
    carbohydratesToday: 200,
    carbohydrateTarget: 250,
    fatToday: 50,
    fatTarget: 70,
    workoutMinutesToday: 45,
    workoutSessionsToday: 1,
    sessionsThisWeek: 3,
    minutesThisWeek: 150,
    plannedSessionsThisWeek: 4,
    previousSessionsThisWeek: 2,
    frequencySeries: series("sessions", [1, 0, 1, 1]),
    durationSeries: series("minutes", [45, 0, 50, 55]),
    dailySessionsSeries: series("daily", [1, 0, 1, 1]),
    completionRate: 0.75,
    sessionsTrend: "up",
    workoutConfidence: "medium",
    caloriesSeries: series("calories", [1800, 2000, 2100, 1900]),
    proteinSeries: series("protein", [60, 80, 90, 110]),
    calorieAdherence: 0.5,
    proteinAdherence: 0.5,
    trackedDays: 4,
    expectedDays: 4,
    nutritionConfidence: "medium",
    recoveryState: "ready",
    insights: [],
    updatedAt: "2026-11-14T12:00:00.000Z",
    ...overrides,
  };
}

describe("calculateProgress", () => {
  it("returns the share of the target", () => {
    expect(calculateProgress(50, 100)).toBe(0.5);
  });

  it("clamps the share between zero and one", () => {
    expect(calculateProgress(150, 100)).toBe(1);
    expect(calculateProgress(-10, 100)).toBe(0);
  });

  it("returns null when the target is unknown", () => {
    expect(calculateProgress(50, null)).toBeNull();
    expect(calculateProgress(50, 0)).toBeNull();
  });

  it("returns null when the value is unknown", () => {
    expect(calculateProgress(null, 100)).toBeNull();
  });
});

describe("buildComparison", () => {
  it("describes the change against the previous value", () => {
    const comparison = buildComparison(120, 100, "yesterday");

    expect(comparison).toEqual({
      current: 120,
      previous: 100,
      absoluteChange: 20,
      percentageChange: 20,
      direction: "up",
      against: "yesterday",
    });
  });

  it("has no percentage when the previous value was zero", () => {
    const comparison = buildComparison(120, 0, "yesterday");

    expect(comparison?.percentageChange).toBeNull();
    expect(comparison?.absoluteChange).toBe(120);
  });

  it("returns null when a value is missing", () => {
    expect(buildComparison(null, 100, "yesterday")).toBeNull();
    expect(buildComparison(100, null, "yesterday")).toBeNull();
  });
});

describe("buildMacro", () => {
  it("keeps a missing value missing", () => {
    const macro = buildMacro("protein", null, 120);

    expect(macro.consumed).toBeNull();
    expect(macro.progress).toBeNull();
  });
});

describe("buildActivityCard", () => {
  it("is empty when no source of steps is connected", () => {
    const card = buildActivityCard(makeInput());

    expect(card.state).toBe("empty");
    expect(card.steps).toBeNull();
    expect(card.stepsTracked).toBe(false);
    expect(card.progress).toBeNull();
  });

  it("is ready when the steps were measured", () => {
    const card = buildActivityCard(
      makeInput({ stepsTracked: true, stepsToday: 6000, stepsYesterday: 4000 }),
    );

    expect(card.state).toBe("ready");
    expect(card.steps).toBe(6000);
    expect(card.progress).toBe(0.75);
    expect(card.comparison?.direction).toBe("up");
  });

  it("is insufficient when the source is connected but silent today", () => {
    const card = buildActivityCard(makeInput({ stepsTracked: true }));

    expect(card.state).toBe("insufficient_data");
  });
});

describe("buildCaloriesCard", () => {
  it("is empty when no meal was logged", () => {
    const card = buildCaloriesCard(
      makeInput({ consumedCaloriesToday: null }),
    );

    expect(card.state).toBe("empty");
    expect(card.consumedCalories).toBeNull();
  });

  it("shows the remaining calories", () => {
    const card = buildCaloriesCard(makeInput());

    expect(card.state).toBe("ready");
    expect(card.remainingCalories).toBe(400);
  });
});

describe("buildNutritionCard", () => {
  it("is empty when no macro is known", () => {
    const card = buildNutritionCard(
      makeInput({
        proteinToday: null,
        carbohydratesToday: null,
        fatToday: null,
      }),
    );

    expect(card.state).toBe("empty");
    expect(card.progress).toBeNull();
  });

  it("averages the macros that could be calculated", () => {
    const card = buildNutritionCard(
      makeInput({ fatToday: null, fatTarget: null }),
    );

    expect(card.state).toBe("ready");
    expect(card.macros).toHaveLength(3);
    expect(card.progress).not.toBeNull();
  });
});

describe("buildBrief", () => {
  it("states the consistency of the week", () => {
    const brief = buildBrief(makeInput());

    expect(brief[0]).toEqual({
      kind: "workout_consistency_up",
      values: { current: 3, previous: 2, unit: "sessions" },
    });
  });

  it("calls out a protein intake below the target", () => {
    const brief = buildBrief(makeInput());

    expect(
      brief.some((item) => item.kind === "protein_below_target"),
    ).toBe(true);
  });

  it("calls out a calorie drift", () => {
    const brief = buildBrief(makeInput());

    expect(brief.some((item) => item.kind === "calorie_drift")).toBe(true);
  });

  it("recommends a recovery when the body needs it", () => {
    const brief = buildBrief(makeInput({ recoveryState: "recovery_recommended" }));

    expect(brief[0]?.kind).toBe("recovery_recommended");
  });

  it("says that nothing was logged when there is nothing to say", () => {
    const brief = buildBrief(
      makeInput({
        previousSessionsThisWeek: null,
        proteinAdherence: null,
        calorieAdherence: null,
        goalProgressPercent: null,
        recoveryState: "ready",
      }),
    );

    expect(brief).toEqual([{ kind: "nothing_logged", values: {} }]);
  });
});

describe("buildRecommendations", () => {
  it("proposes a workout when the day has none", () => {
    const recommendations = buildRecommendations(
      makeInput({ workoutSessionsToday: 0 }),
    );

    expect(recommendations[0]?.kind).toBe("start_workout");
    expect(recommendations[0]?.route).toBe("coach");
  });

  it("counts the sessions that are left in the plan of the week", () => {
    // The sentence reads "you still have {current} sessions left", so the
    // value is what is left, not the size of the plan.
    const [action] = buildRecommendations(
      makeInput({
        workoutSessionsToday: 0,
        plannedSessionsThisWeek: 4,
        sessionsThisWeek: 1,
      }),
    );

    expect(action?.values.current).toBe(3);
  });

  it("never counts a negative number of sessions left", () => {
    const [action] = buildRecommendations(
      makeInput({
        workoutSessionsToday: 0,
        plannedSessionsThisWeek: 2,
        sessionsThisWeek: 5,
      }),
    );

    expect(action?.values.current).toBe(0);
  });

  it("leaves the sessions left missing without a plan", () => {
    // Without a plan the number is unknown, and the client then writes the
    // sentence that has no number instead of printing "{current}".
    const [action] = buildRecommendations(
      makeInput({ workoutSessionsToday: 0, plannedSessionsThisWeek: null }),
    );

    expect(action?.kind).toBe("start_workout");
    expect(action?.values.current).toBeNull();
  });

  it("proposes a protein action when the protein is missing", () => {
    const recommendations = buildRecommendations(makeInput());

    expect(
      recommendations.some((action) => action.kind === "add_protein"),
    ).toBe(true);
  });

  it("proposes to log a meal when nothing was eaten", () => {
    const recommendations = buildRecommendations(
      makeInput({ consumedCaloriesToday: null }),
    );

    expect(
      recommendations.some((action) => action.kind === "log_meal"),
    ).toBe(true);
  });

  it("never proposes a workout when a recovery is needed", () => {
    const recommendations = buildRecommendations(
      makeInput({ workoutSessionsToday: 0, recoveryState: "recovery_recommended" }),
    );

    expect(
      recommendations.some((action) => action.kind === "start_workout"),
    ).toBe(false);
  });

  it("always proposes to ask the coach", () => {
    const recommendations = buildRecommendations(makeInput());

    expect(recommendations.some((action) => action.kind === "ask_coach")).toBe(
      true,
    );
  });
});

describe("buildScore", () => {
  it("excludes a component without data instead of lowering the score", () => {
    const score = buildScore(makeInput({ stepsTracked: false }));

    expect(
      score.components.some((component) => component.id === "activity"),
    ).toBe(false);
    expect(score.score).not.toBeNull();
  });

  it("has no score when nothing is known", () => {
    const score = buildScore(
      makeInput({
        stepsTracked: false,
        workoutSessionsToday: null,
        consumedCaloriesToday: null,
        sessionsThisWeek: 0,
      }),
    );

    expect(score.score).toBeNull();
    expect(score.state).toBe("insufficient_data");
  });
});

describe("buildWidgetStates", () => {
  it("marks the activity widget empty when steps are not tracked", () => {
    const widgets = buildWidgetStates(makeInput());

    expect(widgets.activity).toBe("empty");
  });

  it("marks the body widget insufficient with a single measurement", () => {
    const widgets = buildWidgetStates(makeInput({ sampleCount: 1 }));

    expect(widgets.body).toBe("insufficient_data");
  });

  it("marks the body widget ready with enough measurements", () => {
    const widgets = buildWidgetStates(makeInput());

    expect(widgets.body).toBe("ready");
  });
});

describe("buildDashboard", () => {
  it("is partial when one widget is missing its data", () => {
    const dashboard = buildDashboard(makeInput());

    expect(dashboard.state).toBe("partial");
  });

  it("is empty when nothing is known", () => {
    const dashboard = buildDashboard(
      makeInput({
        currentWeightKg: null,
        goalProgressPercent: null,
        stepsTracked: false,
        workoutSessionsToday: null,
        consumedCaloriesToday: null,
        proteinToday: null,
        carbohydratesToday: null,
        fatToday: null,
        sessionsThisWeek: 0,
        sampleCount: 0,
        insights: [],
      }),
    );

    expect(dashboard.state).toBe("empty");
  });

  it("keeps the missing weight missing", () => {
    const dashboard = buildDashboard(makeInput({ currentWeightKg: null }));

    expect(dashboard.body.currentValue).toBeNull();
    expect(dashboard.goal.currentWeightKg).toBeNull();
  });

  it("charts the weight by default", () => {
    const dashboard = buildDashboard(makeInput());

    expect(dashboard.body.metric).toBe("weight");
    expect(dashboard.body.series.id).toBe("weight");
  });

  it("charts the body mass index when the user asks for it", () => {
    const dashboard = buildDashboard(makeInput({ requestedMetric: "bmi" }));

    expect(dashboard.body.metric).toBe("bmi");
    expect(dashboard.body.series.id).toBe("bmi");
    expect(dashboard.body.unit).toBe("kg/m²");
    expect(dashboard.body.availableMetrics).toEqual(["weight", "bmi"]);
  });

  it("falls back to the weight when the data has no body mass index", () => {
    const dashboard = buildDashboard(
      makeInput({ requestedMetric: "bmi", heightCm: null }),
    );

    expect(dashboard.body.metric).toBe("weight");
    expect(dashboard.body.availableMetrics).toEqual(["weight"]);
  });
});
