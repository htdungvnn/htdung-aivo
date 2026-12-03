import { describe, expect, it } from "vitest";

import {
  basalMetabolicRate,
  expectedWeightChangePerWeek,
  nutritionTarget,
  recalibrateTarget,
  totalDailyEnergyExpenditure,
  weightChangePerWeek,
  type EnergyProfile,
} from "./energy";

/**
 * A profile of a man of 30 years, 180 cm and 80 kg, moderately active.
 */
const man: EnergyProfile = {
  weightKg: 80,
  heightCm: 180,
  age: 30,
  physiologicalProfile: "MALE",
  activityLevel: "ACTIVE",
};

/**
 * A profile of a woman of 30 years, 165 cm and 60 kg, sedentary.
 */
const woman: EnergyProfile = {
  weightKg: 60,
  heightCm: 165,
  age: 30,
  physiologicalProfile: "FEMALE",
  activityLevel: "SEDENTARY",
};

describe("the basal metabolic rate", () => {
  it("calculates the rate of a man with the Mifflin-St Jeor formula", () => {
    // 10 × 80 + 6.25 × 180 − 5 × 30 + 5
    expect(basalMetabolicRate(man)).toBe(1780);
  });

  it("calculates the rate of a woman with the Mifflin-St Jeor formula", () => {
    // 10 × 60 + 6.25 × 165 − 5 × 30 − 161
    expect(basalMetabolicRate(woman)).toBe(1320);
  });

  it("returns null when the weight is missing", () => {
    expect(basalMetabolicRate({ ...man, weightKg: null })).toBeNull();
  });

  it("returns null when the height is missing", () => {
    expect(basalMetabolicRate({ ...man, heightCm: null })).toBeNull();
  });

  it("returns null when the age is missing", () => {
    expect(basalMetabolicRate({ ...man, age: null })).toBeNull();
  });

  it("returns null when the physiological profile is missing", () => {
    expect(
      basalMetabolicRate({ ...man, physiologicalProfile: null }),
    ).toBeNull();
  });

  it("returns null when an input is not plausible", () => {
    expect(basalMetabolicRate({ ...man, weightKg: 0 })).toBeNull();
    expect(basalMetabolicRate({ ...man, heightCm: -10 })).toBeNull();
    expect(basalMetabolicRate({ ...man, age: 0 })).toBeNull();
  });
});

describe("the total daily energy expenditure", () => {
  it("multiplies the basal rate by the activity factor", () => {
    expect(totalDailyEnergyExpenditure(man)).toBe(1780 * 1.55);
  });

  it("uses the sedentary factor when the activity level is unknown", () => {
    expect(
      totalDailyEnergyExpenditure({ ...man, activityLevel: null }),
    ).toBe(1780 * 1.2);
  });

  it("returns null when the basal rate cannot be calculated", () => {
    expect(totalDailyEnergyExpenditure({ ...man, age: null })).toBeNull();
  });
});

describe("the nutrition target", () => {
  it("lowers the maintenance energy for the loss of fat", () => {
    const target = nutritionTarget(man, "LOSE_FAT");

    expect(target).not.toBeNull();
    expect(target!.calories).toBe(Math.round(1780 * 1.55 * 0.85));
  });

  it("raises the maintenance energy for the build of muscle", () => {
    const target = nutritionTarget(man, "BUILD_MUSCLE");

    expect(target).not.toBeNull();
    expect(target!.calories).toBe(Math.round(1780 * 1.55 * 1.1));
  });

  it("keeps the maintenance energy for the maintenance of the health", () => {
    const target = nutritionTarget(man, "MAINTAIN_HEALTH");

    expect(target).not.toBeNull();
    expect(target!.calories).toBe(Math.round(1780 * 1.55));
  });

  it("anchors the protein to the weight of the body", () => {
    const target = nutritionTarget(man, "LOSE_FAT");

    expect(target).not.toBeNull();
    expect(target!.proteinGrams).toBe(128);
  });

  it("gives a quarter of the calories to the fat", () => {
    const target = nutritionTarget(man, "MAINTAIN_HEALTH");

    expect(target).not.toBeNull();
    expect(target!.fatGrams).toBe(Math.round((target!.calories * 0.25) / 9));
  });

  it("gives the rest of the calories to the carbohydrate", () => {
    const target = nutritionTarget(man, "MAINTAIN_HEALTH");

    expect(target).not.toBeNull();
    expect(target!.carbohydrateGrams).toBe(
      Math.max(
        0,
        Math.round(
          (target!.calories - target!.proteinGrams * 4 - target!.fatGrams * 9) /
            4,
        ),
      ),
    );
  });

  it("returns null when an input of the model is missing", () => {
    expect(nutritionTarget({ ...man, heightCm: null }, "LOSE_FAT")).toBeNull();
  });

  it("never goes below the calorie floor", () => {
    // A small woman who is sedentary would get less than the floor.
    const target = nutritionTarget(
      {
        weightKg: 45,
        heightCm: 150,
        age: 45,
        physiologicalProfile: "FEMALE",
        activityLevel: "SEDENTARY",
      },
      "LOSE_FAT",
      1200,
    );

    expect(target).not.toBeNull();
    expect(target!.calories).toBe(1200);
  });

  it("applies no floor when the caller does not know one", () => {
    const target = nutritionTarget(
      {
        weightKg: 45,
        heightCm: 150,
        age: 45,
        physiologicalProfile: "FEMALE",
        activityLevel: "SEDENTARY",
      },
      "LOSE_FAT",
    );

    expect(target).not.toBeNull();
    expect(target!.calories).toBeLessThan(1200);
  });
});

describe("the expected change of the weight", () => {
  it("is negative when the target is below the maintenance", () => {
    const expected = expectedWeightChangePerWeek(2000, 2759);

    expect(expected).not.toBeNull();
    expect(expected!).toBeLessThan(0);
  });

  it("is positive when the target is above the maintenance", () => {
    const expected = expectedWeightChangePerWeek(3000, 2759);

    expect(expected).not.toBeNull();
    expect(expected!).toBeGreaterThan(0);
  });

  it("is the difference of the target and the maintenance, in kilograms", () => {
    expect(expectedWeightChangePerWeek(2000, 2759)).toBeCloseTo(
      ((2000 - 2759) * 7) / 7700,
      6,
    );
  });

  it("returns null when the maintenance is not usable", () => {
    expect(expectedWeightChangePerWeek(2000, 0)).toBeNull();
  });
});

describe("the change of the weight of a week", () => {
  it("is negative when the user lost", () => {
    const change = weightChangePerWeek([
      { date: "2026-01-01", weightKg: 80 },
      { date: "2026-01-08", weightKg: 79 },
    ]);

    expect(change).toBe(-1);
  });

  it("is positive when the user gained", () => {
    const change = weightChangePerWeek([
      { date: "2026-01-01", weightKg: 79 },
      { date: "2026-01-08", weightKg: 80 },
    ]);

    expect(change).toBe(1);
  });

  it("returns null when the user has no measurement a week old", () => {
    const change = weightChangePerWeek([
      { date: "2026-01-01", weightKg: 80 },
      { date: "2026-01-03", weightKg: 79.5 },
    ]);

    expect(change).toBeNull();
  });

  it("returns null when the user never weighed themselves", () => {
    expect(weightChangePerWeek([])).toBeNull();
  });

  it("counts the last measurement of a day only", () => {
    const change = weightChangePerWeek([
      { date: "2026-01-01", weightKg: 80 },
      { date: "2026-01-01", weightKg: 80.4 },
      { date: "2026-01-08", weightKg: 79.6 },
    ]);

    expect(change).toBe(-0.8);
  });

  it("reads the measurements in any order", () => {
    const change = weightChangePerWeek([
      { date: "2026-01-08", weightKg: 79 },
      { date: "2026-01-01", weightKg: 80 },
    ]);

    expect(change).toBe(-1);
  });

  it("normalizes a longer span to a weekly rate", () => {
    const change = weightChangePerWeek([
      { date: "2026-01-01", weightKg: 80 },
      { date: "2026-01-29", weightKg: 78 },
    ]);

    // Two kilograms over four weeks is half a kilogram a week.
    expect(change).toBe(-0.5);
  });

  it("uses the measurement nearest to the week mark", () => {
    const change = weightChangePerWeek([
      { date: "2026-01-01", weightKg: 80 },
      { date: "2026-01-05", weightKg: 79.4 },
      { date: "2026-01-08", weightKg: 79 },
    ]);

    // The reference is the day a week before the latest one, not the oldest
    // sample of the window.
    expect(change).toBe(-1);
  });
});

describe("the recalibration of a target", () => {
  /**
   * The inputs of a recalibration of a man who is losing too fast.
   */
  const losingTooFast = {
    targetCalories: 2000,
    tdeeCalories: 2759,
    weightChangePerWeekKg: -1.2,
    weightKg: 80,
    goal: "LOSE_FAT" as const,
    calorieFloor: 1500,
  };

  it("raises the target when the user loses faster than the plan asks", () => {
    const result = recalibrateTarget(losingTooFast);

    expect(result).not.toBeNull();
    expect(result!.reason).toBe("RAISED");
    expect(result!.adjustment).toBe(0.05);
    expect(result!.calories).toBe(2100);
  });

  it("lowers the target when the user does not lose", () => {
    const result = recalibrateTarget({
      ...losingTooFast,
      weightChangePerWeekKg: 0.4,
    });

    expect(result).not.toBeNull();
    expect(result!.reason).toBe("LOWERED");
    expect(result!.adjustment).toBe(-0.05);
    expect(result!.calories).toBe(1900);
  });

  it("keeps the target when the user loses exactly as planned", () => {
    // The target of 2000 against a maintenance of 2759 expects a loss of
    // 0.69 kg a week.
    const result = recalibrateTarget({
      ...losingTooFast,
      weightChangePerWeekKg: -0.69,
    });

    expect(result).toBeNull();
  });

  it("keeps the target when the weight moved less than three hundred grams", () => {
    const result = recalibrateTarget({
      ...losingTooFast,
      weightChangePerWeekKg: -0.2,
    });

    expect(result).toBeNull();
  });

  it("moves the target when the weight moved exactly three hundred grams", () => {
    const result = recalibrateTarget({
      ...losingTooFast,
      weightChangePerWeekKg: -0.3,
    });

    expect(result).not.toBeNull();
    // The plan expected a loss of 0.69 kg, the user lost 0.3 kg: the target
    // was too low, so it is lowered.
    expect(result!.reason).toBe("LOWERED");
  });

  it("keeps the target when there is no trend of the weight", () => {
    const result = recalibrateTarget({
      ...losingTooFast,
      weightChangePerWeekKg: null,
    });

    expect(result).toBeNull();
  });

  it("never goes below the calorie floor", () => {
    const result = recalibrateTarget({
      ...losingTooFast,
      targetCalories: 1500,
      tdeeCalories: 2000,
      weightChangePerWeekKg: 0.5,
    });

    expect(result).not.toBeNull();
    // The lowering would give 1425 kcal, the floor keeps the target at 1500.
    expect(result!.calories).toBe(1500);
  });

  it("applies no floor when the caller does not know one", () => {
    const result = recalibrateTarget({
      ...losingTooFast,
      targetCalories: 1500,
      tdeeCalories: 2000,
      weightChangePerWeekKg: 0.5,
      calorieFloor: null,
    });

    expect(result).not.toBeNull();
    expect(result!.calories).toBe(1425);
  });

  it("recomputes the macros from the new calories", () => {
    const result = recalibrateTarget(losingTooFast);

    expect(result).not.toBeNull();
    expect(result!.proteinGrams).toBe(128);
    expect(result!.fatGrams).toBe(Math.round((2100 * 0.25) / 9));
  });

  it("returns null when the target is not usable", () => {
    expect(
      recalibrateTarget({ ...losingTooFast, targetCalories: 0 }),
    ).toBeNull();
    expect(recalibrateTarget({ ...losingTooFast, weightKg: 0 })).toBeNull();
  });

  it("is idempotent: the same inputs always produce the same result", () => {
    const first = recalibrateTarget(losingTooFast);
    const second = recalibrateTarget(losingTooFast);

    expect(first).toEqual(second);
  });
});
