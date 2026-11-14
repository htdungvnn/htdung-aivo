import { describe, expect, it } from "vitest";

import {
  calculateAdherence,
  calculateCalorieBalance,
  calculateNutritionAnalytics,
  calculateTargetAdherence,
  confidenceForNutrition,
  mean,
} from "./nutrition";

/**
 * A day of nutrition data.
 */
function day(
  date: string,
  calories: number,
  proteinGrams = 100,
  carbohydrateGrams = 200,
  fatGrams = 60,
) {
  return { date, calories, proteinGrams, carbohydrateGrams, fatGrams };
}

describe("the average of a series", () => {
  it("averages the values", () => {
    expect(mean([100, 200])).toBe(150);
  });

  it("returns null for an empty series", () => {
    expect(mean([])).toBeNull();
  });
});

describe("the adherence of the calories", () => {
  it("counts the days inside the band", () => {
    const adherence = calculateAdherence(
      [1800, 1900, 2000],
      1900,
      0.05,
    );

    // Only 1900 sits inside the band of five percent around 1900.
    expect(adherence).toBeCloseTo(1 / 3);
  });

  it("returns null without a target", () => {
    expect(calculateAdherence([1900], null)).toBeNull();
  });

  it("returns null without a tracked day", () => {
    expect(calculateAdherence([], 1900)).toBeNull();
  });

  it("returns null for a target of zero", () => {
    expect(calculateAdherence([1900], 0)).toBeNull();
  });

  it("accepts a day exactly on the boundary", () => {
    const adherence = calculateAdherence([1900], 1900, 0.05);

    expect(adherence).toBe(1);
  });
});

describe("the adherence of the protein", () => {
  it("counts the days that reached the target", () => {
    expect(calculateTargetAdherence([130, 100, 140], 130)).toBeCloseTo(2 / 3);
  });

  it("returns null without a target", () => {
    expect(calculateTargetAdherence([130], null)).toBeNull();
  });
});

describe("the balance of the calories", () => {
  it("computes the difference against the target", () => {
    expect(calculateCalorieBalance(1820, 1900)).toBe(-80);
  });

  it("returns null without a target", () => {
    expect(calculateCalorieBalance(1820, null)).toBeNull();
  });
});

describe("the nutrition analytics", () => {
  it("averages the tracked days only", () => {
    const nutrition = calculateNutritionAnalytics({
      days: [day("2026-11-01", 1800), day("2026-11-02", 2000)],
      targetCalories: 1900,
      targetProteinGrams: 130,
      expectedDays: 30,
    });

    expect(nutrition.averageCalories).toBe(1900);
    expect(nutrition.trackedDays).toBe(2);
    expect(nutrition.expectedDays).toBe(30);
  });

  it("measures the adherence against the tracked days", () => {
    const nutrition = calculateNutritionAnalytics({
      days: [day("2026-11-01", 1900), day("2026-11-02", 1900)],
      targetCalories: 1900,
      targetProteinGrams: 130,
      expectedDays: 30,
    });

    expect(nutrition.calorieAdherence).toBe(1);
    expect(nutrition.proteinAdherence).toBe(0);
  });

  it("keeps the metrics missing without a tracked day", () => {
    const nutrition = calculateNutritionAnalytics({
      days: [],
      targetCalories: 1900,
      targetProteinGrams: 130,
      expectedDays: 30,
    });

    expect(nutrition.averageCalories).toBeNull();
    expect(nutrition.calorieAdherence).toBeNull();
    expect(nutrition.proteinAdherence).toBeNull();
    expect(nutrition.trackedDays).toBe(0);
    expect(nutrition.caloriesSeries.points).toEqual([]);
  });

  it("builds the series of the calories and the protein", () => {
    const nutrition = calculateNutritionAnalytics({
      days: [day("2026-11-01", 1800, 120)],
      targetCalories: 1900,
      targetProteinGrams: 130,
      expectedDays: 1,
    });

    expect(nutrition.caloriesSeries.points).toEqual([
      { timestamp: "2026-11-01", value: 1800 },
    ]);
    expect(nutrition.proteinSeries.points).toEqual([
      { timestamp: "2026-11-01", value: 120 },
    ]);
    expect(nutrition.macroSeries).toHaveLength(3);
  });
});

describe("the confidence of a nutrition analysis", () => {
  it("is high with many tracked days", () => {
    expect(confidenceForNutrition(7, 0.8)).toBe("high");
  });

  it("is medium with a few tracked days", () => {
    expect(confidenceForNutrition(3, 0.3)).toBe("medium");
  });

  it("is low with a single tracked day", () => {
    expect(confidenceForNutrition(1, 0.03)).toBe("low");
  });
});
