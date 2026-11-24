import { describe, expect, it } from "vitest";

import type { Meal } from "@aivo/types";

import { recentFoods } from "./recent-foods";

/**
 * A meal of the diary, with the foods it carries.
 */
function meal(
  id: string,
  consumedAt: string,
  foods: { name: string; nameEn?: string | null; grams?: number }[],
): Meal {
  return {
    id,
    userId: "user-1",
    type: "LUNCH",
    consumedAt,
    foods: foods.map((food, index) => ({
      id: `${id}-${index}`,
      name: food.name,
      nameEn: food.nameEn ?? null,
      amount: { value: food.grams ?? 200, unit: "GRAM" },
      grams: food.grams ?? 200,
      nutrition: {
        calories: 500,
        protein: 30,
        carbohydrates: 60,
        fat: 15,
        fiber: 3,
      },
      source: "AIVO_CURATED",
      confidence: "HIGH",
    })),
    nutrition: {
      calories: 500,
      protein: 30,
      carbohydrates: 60,
      fat: 15,
      fiber: 3,
    },
    source: "MANUAL",
    scanId: null,
    hasPhoto: false,
    aiNutrition: null,
    createdAt: consumedAt,
  };
}

describe("the foods the user ate recently", () => {
  it("offers the food of the last meal first", () => {
    const meals = [
      meal("meal-1", "2026-11-23T04:00:00.000Z", [{ name: "Phở bò" }]),
      meal("meal-2", "2026-11-24T04:00:00.000Z", [{ name: "Cơm tấm" }]),
    ];

    const foods = recentFoods(meals);

    expect(foods[0]?.name).toBe("Cơm tấm");
    expect(foods[1]?.name).toBe("Phở bò");
  });

  it("offers a food the user ate twice only once", () => {
    const meals = [
      meal("meal-1", "2026-11-23T04:00:00.000Z", [{ name: "Cơm tấm" }]),
      meal("meal-2", "2026-11-24T04:00:00.000Z", [{ name: "Cơm tấm" }]),
    ];

    expect(recentFoods(meals)).toHaveLength(1);
  });

  it("keeps the portion of the most recent meal", () => {
    const meals = [
      meal("meal-1", "2026-11-23T04:00:00.000Z", [
        { name: "Cơm tấm", grams: 300 },
      ]),
      meal("meal-2", "2026-11-24T04:00:00.000Z", [
        { name: "Cơm tấm", grams: 180 },
      ]),
    ];

    expect(recentFoods(meals)[0]?.grams).toBe(180);
  });

  it("keeps the English name of the food", () => {
    const meals = [
      meal("meal-1", "2026-11-24T04:00:00.000Z", [
        { name: "Cơm tấm", nameEn: "Broken rice" },
      ]),
    ];

    expect(recentFoods(meals)[0]?.nameEn).toBe("Broken rice");
  });

  it("never offers more foods than the limit", () => {
    const meals = [
      meal("meal-1", "2026-11-24T04:00:00.000Z", [
        { name: "A" },
        { name: "B" },
        { name: "C" },
      ]),
    ];

    expect(recentFoods(meals, 2)).toHaveLength(2);
  });

  it("offers nothing when the diary is empty", () => {
    expect(recentFoods([])).toEqual([]);
  });
});
