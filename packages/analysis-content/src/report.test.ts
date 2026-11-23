import { describe, expect, it } from "vitest";

import type {
  AnalysisOverview,
  BodyAnalysis,
  NutritionAnalysis,
  RecoveryAnalysis,
  WorkoutAnalysis,
} from "@aivo/types";

import { bodyBlock, nutritionBlock, reportOf, workoutBlock } from "./report";

/**
 * The report of the analysis.
 *
 * The report is the second view of the AI assistant: a weekly report of what
 * the data shows. Every number of the report comes from the server, so the
 * view model only formats what the server sent and never calculates a
 * metric of its own.
 */
function body(overrides: Partial<BodyAnalysis> = {}): BodyAnalysis {
  return {
    currentWeightKg: 85,
    startingWeightKg: 86,
    targetWeightKg: 78,
    weightChangeKg: 0,
    weightChangePercent: 0,
    bmi: 24.6,
    weightMovingAverageKg: 85,
    weightTrend: { direction: "stable", sampleCount: 6, confidence: "high" },
    weightSeries: { id: "weight", labelKey: "Cân nặng", unit: "kg", points: [] },
    weightMovingAverageSeries: {
      id: "weight_ma",
      labelKey: "Trung bình",
      unit: "kg",
      points: [],
    },
    dataCompleteness: 1,
    sampleCount: 6,
    confidence: "high",
    ...overrides,
  };
}

function nutrition(overrides: Partial<NutritionAnalysis> = {}): NutritionAnalysis {
  return {
    averageCalories: 693,
    targetCalories: 2000,
    averageProteinGrams: 40,
    targetProteinGrams: 120,
    averageCarbohydrateGrams: 80,
    averageFatGrams: 20,
    calorieAdherence: 0,
    proteinAdherence: 0,
    trackedDays: 1,
    expectedDays: 30,
    caloriesSeries: { id: "kcal", labelKey: "Calo", unit: "kcal", points: [] },
    proteinSeries: { id: "protein", labelKey: "Protein", unit: "g", points: [] },
    macroSeries: [],
    confidence: "low",
    mealPhotos: [],
    ...overrides,
  };
}

function workout(overrides: Partial<WorkoutAnalysis> = {}): WorkoutAnalysis {
  return {
    completedSessions: 1,
    plannedSessions: 12,
    completionRate: 1 / 12,
    durationMinutes: 0,
    averageDurationMinutes: null,
    sessionLoad: 0,
    weeklyFrequencySeries: {
      id: "sessions",
      labelKey: "Buổi tập",
      unit: "buổi",
      points: [],
    },
    loadSeries: { id: "load", labelKey: "Khối lượng", unit: "", points: [] },
    muscleLoad: [],
    previousCompletedSessions: null,
    frequencyTrend: { direction: "up", sampleCount: 2, confidence: "low" },
    confidence: "low",
    ...overrides,
  };
}

function recovery(
  overrides: Partial<RecoveryAnalysis> = {},
): RecoveryAnalysis {
  return {
    state: "mostly_ready",
    muscles: [],
    timeline: [],
    missingInputs: [],
    confidence: "low",
    ...overrides,
  };
}

describe("the report of the analysis", () => {
  it("names the four metrics of the body", () => {
    const block = bodyBlock("vi", body());

    expect(block.metrics).toHaveLength(4);
    expect(block.metrics[0]?.value).toBe("85,0");
    expect(block.metrics[0]?.unit).toBe("kg");
    expect(block.metrics[2]?.value).toBe("24,6");
  });

  it("names the distance that is left to the target", () => {
    const block = bodyBlock("vi", body());

    expect(block.metrics[0]?.noteKey).toBe("analysis.body.remaining");
    expect(block.metrics[0]?.noteVars).toEqual({ weight: "7,0" });
  });

  it("writes the weight of the user in the language of the reader", () => {
    const block = bodyBlock("en", body());

    expect(block.metrics[0]?.value).toBe("85.0");
  });

  it("calls a weight that never moved stable", () => {
    const block = bodyBlock("vi", body({ weightChangeKg: 0.04 }));

    expect(block.isStable).toBe(true);
    expect(block.metrics[1]?.noteKey).toBe("analysis.body.stable");
  });

  it("leaves a missing weight missing instead of writing a zero", () => {
    const block = bodyBlock("vi", body({ currentWeightKg: null }));

    expect(block.metrics[0]?.value).toBeNull();
    expect(block.target).toBe("78,0");
  });

  it("divides the average of the calories by the target the server sent", () => {
    const block = nutritionBlock("vi", nutrition());

    expect(block.progress).toBeCloseTo(693 / 2000, 5);
    expect(block.averageCalories).toBe("693");
    expect(block.targetCalories).toBe("2.000");
  });

  it("leaves the progress of the calories missing without a target", () => {
    const block = nutritionBlock("vi", nutrition({ targetCalories: null }));

    expect(block.progress).toBeNull();
  });

  it("reads the completion of the plan from the server", () => {
    const block = workoutBlock(workout(), recovery());

    expect(block.sessions).toBe(1);
    expect(block.plannedSessions).toBe(12);
    expect(block.completion).toBeCloseTo(1 / 12, 5);
  });

  it("names the state of the recovery the server sent", () => {
    const block = workoutBlock(workout(), recovery({ state: "ready" }));

    expect(block.recoveryStateKey).toBe("analysis.recovery.ready");
  });

  it("assembles the three blocks of an overview", () => {
    const overview = {
      body: body(),
      nutrition: nutrition(),
      workout: workout(),
      recovery: recovery(),
    } as AnalysisOverview;

    const report = reportOf("vi", overview);

    expect(report.body.metrics).toHaveLength(4);
    expect(report.nutrition.averageCalories).toBe("693");
    expect(report.workout.sessions).toBe(1);
  });
});
