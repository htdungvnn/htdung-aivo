import { describe, expect, it } from "vitest";

import type { AnalysisOverview } from "@aivo/types";

import {
  bmiMetric,
  bodyMetrics,
  completenessMetric,
  dimensionMetrics,
  movementMetrics,
  nutritionMetrics,
  progressMetric,
  recoveryMetrics,
  shareMetric,
  weightChangeMetric,
  weightMetric,
  workoutMetrics,
} from "./view-model";

/**
 * An overview without any measurement.
 */
function overview(overrides: Partial<AnalysisOverview> = {}): AnalysisOverview {
  return {
    period: "30d",
    from: "2026-10-15",
    to: "2026-11-13",
    body: {
      currentWeightKg: null,
      startingWeightKg: null,
      targetWeightKg: null,
      weightChangeKg: null,
      weightChangePercent: null,
      bmi: null,
      weightMovingAverageKg: null,
      weightTrend: {
        direction: "insufficient_data",
        sampleCount: 0,
        confidence: "low",
      },
      weightSeries: { id: "weight", labelKey: "Cân nặng", unit: "kg", points: [] },
      weightMovingAverageSeries: {
        id: "weight_ma",
        labelKey: "Trung bình",
        unit: "kg",
        points: [],
      },
      dataCompleteness: 0,
      sampleCount: 0,
      confidence: "low",
    },
    goal: {
      type: "unknown",
      progressPercent: null,
      startWeightKg: null,
      targetWeightKg: null,
      currentWeightKg: null,
      confidence: "low",
    },
    nutrition: {
      averageCalories: null,
      targetCalories: null,
      averageProteinGrams: null,
      targetProteinGrams: null,
      averageCarbohydrateGrams: null,
      averageFatGrams: null,
      calorieAdherence: null,
      proteinAdherence: null,
      trackedDays: 0,
      expectedDays: 30,
      caloriesSeries: {
        id: "calories",
        labelKey: "Calo",
        unit: "kcal",
        points: [],
      },
      proteinSeries: { id: "protein", labelKey: "Protein", unit: "g", points: [] },
      macroSeries: [],
      mealPhotos: [],
      confidence: "low",
    },
    workout: {
      completedSessions: 0,
      plannedSessions: null,
      completionRate: null,
      durationMinutes: 0,
      averageDurationMinutes: null,
      sessionLoad: 0,
      weeklyFrequencySeries: {
        id: "frequency",
        labelKey: "Số buổi",
        unit: "buổi",
        points: [],
      },
      loadSeries: { id: "load", labelKey: "Khối lượng", unit: "", points: [] },
      muscleLoad: [],
      previousCompletedSessions: null,
      frequencyTrend: {
        direction: "insufficient_data",
        sampleCount: 0,
        confidence: "low",
      },
      confidence: "low",
    },
    movement: {
      quality: null,
      validRepRate: null,
      detectedReps: 0,
      validReps: 0,
      qualityTrend: {
        direction: "insufficient_data",
        sampleCount: 0,
        confidence: "low",
      },
      qualitySeries: {
        id: "quality",
        labelKey: "Chất lượng",
        unit: "",
        points: [],
      },
      formIssues: [],
      formIssueTrends: [],
      confidence: "low",
    },
    recovery: {
      state: "insufficient_data",
      muscles: [],
      timeline: [],
      missingInputs: [],
      confidence: "low",
    },
    insights: [],
    ...overrides,
  };
}

describe("weightMetric", () => {
  it("writes the weight with its unit", () => {
    expect(weightMetric("en", 70.4)).toBe("70.4 kg");
  });

  it("uses the decimal separator of the locale", () => {
    expect(weightMetric("vi", 70.4)).toBe("70,4 kg");
  });

  it("has no value when the weight is missing", () => {
    expect(weightMetric("en", null)).toBeNull();
  });
});

describe("weightChangeMetric", () => {
  it("writes the sign of the change", () => {
    expect(weightChangeMetric("en", 1.2)).toBe("+1.2 kg");
    expect(weightChangeMetric("en", -1.2)).toBe("-1.2 kg");
  });

  it("uses the decimal separator of the locale", () => {
    expect(weightChangeMetric("vi", 1.2)).toBe("+1,2 kg");
  });

  it("has no value when the change is missing", () => {
    expect(weightChangeMetric("en", null)).toBeNull();
  });
});

describe("bmiMetric", () => {
  it("keeps one decimal", () => {
    expect(bmiMetric("en", 22.86)).toBe("22.9");
    expect(bmiMetric("vi", 22.86)).toBe("22,9");
  });

  it("has no value when the body mass index is missing", () => {
    expect(bmiMetric("en", null)).toBeNull();
  });
});

describe("shareMetric", () => {
  it("writes the share as a percentage", () => {
    expect(shareMetric("en", 0.5)).toBe("50%");
  });

  it("has no value when the share is missing", () => {
    expect(shareMetric("en", null)).toBeNull();
  });
});

describe("progressMetric", () => {
  it("writes the progress as a percentage", () => {
    expect(progressMetric("en", 0.25)).toBe("25%");
  });

  it("has no value when the progress is missing", () => {
    expect(progressMetric("en", null)).toBeNull();
  });
});

describe("completenessMetric", () => {
  it("writes the tracked days against the expected days", () => {
    expect(completenessMetric("en", 12, 30)).toBe("12/30");
  });
});

describe("the metrics of the dimensions", () => {
  it("shows the body metrics of the server", () => {
    const base = overview();
    const metrics = bodyMetrics(
      "en",
      overview({
        body: {
          ...base.body,
          currentWeightKg: 70,
          weightChangeKg: -1.5,
          bmi: 22.4,
          weightMovingAverageKg: 70.2,
        },
      }).body,
    );

    expect(metrics.map((metric) => metric.value)).toEqual([
      "70.0 kg",
      "-1.5 kg",
      "22.4",
      "70.2 kg",
    ]);
  });

  it("shows the body metrics as missing when there is no measurement", () => {
    const metrics = bodyMetrics("en", overview().body);

    expect(metrics.every((metric) => metric.value === null)).toBe(true);
  });

  it("shows the nutrition metrics of the server", () => {
    const base = overview();
    const metrics = nutritionMetrics(
      "en",
      overview({
        nutrition: {
          ...base.nutrition,
          averageCalories: 1850.4,
          calorieAdherence: 0.6,
          proteinAdherence: 0.75,
          trackedDays: 12,
        },
      }).nutrition,
    );

    expect(metrics.map((metric) => metric.value)).toEqual([
      "1,850 kcal",
      "60%",
      "75%",
      "12/30",
    ]);
  });

  it("shows the workout metrics of the server", () => {
    const base = overview();
    const metrics = workoutMetrics(
      "en",
      overview({
        workout: {
          ...base.workout,
          completedSessions: 12,
          completionRate: 0.8,
          durationMinutes: 240,
          sessionLoad: 430,
        },
      }).workout,
    );

    expect(metrics.map((metric) => metric.value)).toEqual([
      "12",
      "80%",
      "240 min",
      "430",
    ]);
  });

  it("writes the training minutes in Vietnamese", () => {
    const base = overview();
    const metrics = workoutMetrics(
      "vi",
      overview({ workout: { ...base.workout, durationMinutes: 0 } }).workout,
    );

    expect(metrics[2]?.value).toBe("0 phút");
  });

  it("shows the movement metrics of the server", () => {
    const base = overview();
    const metrics = movementMetrics(
      "en",
      overview({
        movement: {
          ...base.movement,
          quality: 82,
          validRepRate: 0.9,
          detectedReps: 120,
          confidence: "high",
        },
      }).movement,
    );

    expect(metrics.map((metric) => metric.value)).toEqual([
      "82",
      "90%",
      "120",
      "analysis.confidence.high",
    ]);
  });

  it("shows the recovery state in the language of the visitor", () => {
    const base = overview();
    const metrics = recoveryMetrics(
      "en",
      overview({
        recovery: {
          ...base.recovery,
          state: "recovery_recommended",
          confidence: "medium",
          muscles: [
            {
              muscleGroup: "chest",
              state: "ready",
              recentLoad: 100,
              hoursSinceLastLoad: 48,
              confidence: "medium",
            },
          ],
          timeline: [{ date: "2026-11-13", state: "mostly_ready" }],
        },
      }).recovery,
    );

    expect(metrics.map((metric) => metric.value)).toEqual([
      "analysis.recovery.recovery_recommended",
      "analysis.confidence.medium",
      "1",
      "1",
    ]);
  });
});

describe("dimensionMetrics", () => {
  it("reads the body of the overview", () => {
    expect(dimensionMetrics("en", overview(), "body")).toEqual(
      bodyMetrics("en", overview().body),
    );
  });

  it("reads the recovery of the overview", () => {
    expect(dimensionMetrics("en", overview(), "recovery")).toEqual(
      recoveryMetrics("en", overview().recovery),
    );
  });
});
