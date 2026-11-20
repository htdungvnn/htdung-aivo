import { describe, expect, it } from "vitest";

import {
  isPlausibleReestimation,
  type ReestimatedFood,
} from "./meal-reestimation.provider";

/**
 * A food whose energy agrees with its macronutrients.
 */
const rice: ReestimatedFood = {
  per100g: {
    calories: 130,
    protein: 3,
    carbohydrates: 28,
    fat: 0.3,
    fiber: 0.4,
  },
  portionGrams: 200,
};

describe("the plausibility of a recalculation", () => {
  it("accepts an estimate whose energy agrees with its macronutrients", () => {
    expect(isPlausibleReestimation(rice)).toBe(true);
  });

  it("rejects an estimate whose energy is far from its macronutrients", () => {
    expect(
      isPlausibleReestimation({
        ...rice,
        per100g: { ...rice.per100g, calories: 800 },
      }),
    ).toBe(false);
  });

  it("rejects an estimate above the energy of pure fat", () => {
    expect(
      isPlausibleReestimation({
        ...rice,
        per100g: { ...rice.per100g, calories: 950 },
      }),
    ).toBe(false);
  });

  it("rejects an estimate whose macronutrients weigh more than the food", () => {
    expect(
      isPlausibleReestimation({
        ...rice,
        per100g: {
          calories: 200,
          protein: 40,
          carbohydrates: 50,
          fat: 30,
          fiber: 10,
        },
      }),
    ).toBe(false);
  });

  it("rejects an estimate with a negative value", () => {
    expect(
      isPlausibleReestimation({
        ...rice,
        per100g: { ...rice.per100g, protein: -3 },
      }),
    ).toBe(false);
  });

  it("rejects an estimate with a portion of no weight", () => {
    expect(
      isPlausibleReestimation({ ...rice, portionGrams: 0 }),
    ).toBe(false);
  });
});
