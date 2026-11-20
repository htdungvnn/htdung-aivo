import { describe, expect, it } from "vitest";

import {
  effectivePrice,
  EMPTY_NUTRITION,
  FOODS,
  gramsToPortion,
  foodsMatching,
  mealNutrition,
  normalizeFoodText,
  portionToGrams,
  remainingNutrition,
  round,
  scaleToGrams,
  sumNutrition,
} from "./index";

describe("scaleToGrams", () => {
  it("scales the nutrition of 100 grams to a portion", () => {
    const per100g = {
      calories: 130,
      protein: 2.7,
      carbohydrates: 28.2,
      fat: 0.3,
      fiber: 0.4,
    };

    expect(scaleToGrams(per100g, 180)).toEqual({
      calories: 234,
      protein: 4.9,
      carbohydrates: 50.8,
      fat: 0.5,
      fiber: 0.7,
    });
  });

  it("rounds the calories to a whole number", () => {
    const per100g = {
      calories: 130,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      fiber: 0,
    };

    expect(scaleToGrams(per100g, 15).calories).toBe(20);
  });

  it("returns zero for an empty portion", () => {
    const per100g = {
      calories: 130,
      protein: 2.7,
      carbohydrates: 28.2,
      fat: 0.3,
      fiber: 0.4,
    };

    expect(scaleToGrams(per100g, 0)).toEqual(EMPTY_NUTRITION);
  });
});

describe("sumNutrition", () => {
  it("adds up the nutrition of several foods", () => {
    const total = sumNutrition([
      {
        calories: 234,
        protein: 4.9,
        carbohydrates: 50.8,
        fat: 0.5,
        fiber: 0.7,
      },
      { calories: 260, protein: 26.4, carbohydrates: 0, fat: 18, fiber: 0 },
    ]);

    expect(total).toEqual({
      calories: 494,
      protein: 31.3,
      carbohydrates: 50.8,
      fat: 18.5,
      fiber: 0.7,
    });
  });

  it("returns zero for an empty list", () => {
    expect(sumNutrition([])).toEqual(EMPTY_NUTRITION);
  });
});

describe("remainingNutrition", () => {
  it("subtracts the consumed nutrition from the target", () => {
    const remaining = remainingNutrition(
      { calories: 1840, protein: 120, carbohydrates: 210, fat: 60, fiber: 25 },
      { calories: 1420, protein: 92, carbohydrates: 154, fat: 44, fiber: 18 },
    );

    expect(remaining).toEqual({
      calories: 420,
      protein: 28,
      carbohydrates: 56,
      fat: 16,
      fiber: 7,
    });
  });

  it("never reports a negative remainder", () => {
    const remaining = remainingNutrition(
      { calories: 500, protein: 50, carbohydrates: 50, fat: 20, fiber: 10 },
      { calories: 900, protein: 80, carbohydrates: 10, fat: 5, fiber: 2 },
    );

    expect(remaining.calories).toBe(0);
    expect(remaining.protein).toBe(0);
  });
});

describe("portionToGrams", () => {
  const rice = FOODS.find((entry) => entry.id === "rice-white-cooked")!;
  const egg = FOODS.find((entry) => entry.id === "egg-boiled")!;

  it("returns the grams of a gram portion", () => {
    expect(portionToGrams(rice, { value: 180, unit: "GRAM" })).toBe(180);
  });

  it("converts a piece portion using the weight of one piece", () => {
    expect(portionToGrams(egg, { value: 2, unit: "PIECE" })).toBe(110);
  });

  it("throws when the weight of one piece is unknown", () => {
    expect(() => portionToGrams(rice, { value: 1, unit: "PIECE" })).toThrow();
  });

  it("uses the typical serving for a bowl", () => {
    expect(portionToGrams(rice, { value: 1, unit: "BOWL" })).toBe(
      rice.typicalServingGrams,
    );
  });
});

describe("gramsToPortion", () => {
  const egg = FOODS.find((entry) => entry.id === "egg-boiled")!;

  it("reports a single piece when the weight matches", () => {
    expect(gramsToPortion(egg, 55)).toEqual({ value: 1, unit: "PIECE" });
  });

  it("reports grams when the weight does not match a piece", () => {
    expect(gramsToPortion(egg, 80)).toEqual({ value: 80, unit: "GRAM" });
  });
});

describe("mealNutrition", () => {
  it("equals the sum of the nutrition of the ingredients", () => {
    const meal = {
      ingredients: [
        {
          food: FOODS.find((entry) => entry.id === "rice-white-cooked")!,
          grams: 200,
        },
        {
          food: FOODS.find((entry) => entry.id === "egg-fried")!,
          grams: 55,
        },
      ],
    };

    expect(mealNutrition(meal).calories).toBe(260 + 108);
  });
});

describe("normalizeFoodText", () => {
  it("removes the diacritics and lowercases the text", () => {
    expect(normalizeFoodText("  Phở Bò ")).toBe("pho bo");
  });
});

describe("foodsMatching", () => {
  it("matches a Vietnamese name", () => {
    const matches = foodsMatching("Cơm trắng", FOODS);

    expect(matches.map((entry) => entry.id)).toContain("rice-white-cooked");
  });

  it("matches a Vietnamese name without diacritics", () => {
    const matches = foodsMatching("com trang", FOODS);

    expect(matches.map((entry) => entry.id)).toContain("rice-white-cooked");
  });

  it("matches an English name", () => {
    const matches = foodsMatching("steamed white rice", FOODS);

    expect(matches.map((entry) => entry.id)).toContain("rice-white-cooked");
  });

  it("returns nothing for an empty query", () => {
    expect(foodsMatching("   ", FOODS)).toEqual([]);
  });

  it("returns nothing for an unknown food", () => {
    expect(foodsMatching("không tồn tại", FOODS)).toEqual([]);
  });
});

describe("round", () => {
  it("rounds to a fixed number of decimals", () => {
    expect(round(12.340000000000001, 1)).toBe(12.3);
    expect(round(12.36)).toBe(12);
  });
});

describe("effectivePrice", () => {
  const food = FOODS.find((entry) => entry.id === "rice-white-cooked")!;

  it("takes the price of the package when there is no observation", () => {
    const price = effectivePrice(food, []);

    expect(price).not.toBeNull();
    expect(price!.priceVnd).toBe(food.priceVnd);
    expect(price!.source).toBe("CURATED_ESTIMATE");
  });

  it("takes the latest observation of the food", () => {
    const price = effectivePrice(food, [
      {
        foodId: food.id,
        priceVnd: 5000,
        observedAt: "2026-11-01",
        source: "CURATED_ESTIMATE",
      },
      {
        foodId: food.id,
        priceVnd: 5500,
        observedAt: "2026-11-15",
        source: "MERCHANT_CURRENT",
      },
    ]);

    expect(price).not.toBeNull();
    expect(price!.priceVnd).toBe(5500);
    expect(price!.source).toBe("MERCHANT_CURRENT");
    expect(price!.observedAt).toBe("2026-11-15");
  });

  it("ignores the observations of the other foods", () => {
    const price = effectivePrice(food, [
      {
        foodId: "another-food",
        priceVnd: 99000,
        observedAt: "2026-11-15",
        source: "MERCHANT_CURRENT",
      },
    ]);

    expect(price).not.toBeNull();
    expect(price!.priceVnd).toBe(food.priceVnd);
  });

  it("returns nothing when neither the observations nor the food carry a price", () => {
    expect(effectivePrice({ id: "unknown", priceVnd: undefined }, [])).toBeNull();
  });
});
