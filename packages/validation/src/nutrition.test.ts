import { describe, expect, it } from "vitest";

import {
  createMealRequestSchema,
  mealPlanRequestSchema,
  mealPlanReplaceRequestSchema,
  nutritionScanRequestSchema,
  portionAmountSchema,
  recommendationRequestSchema,
  updateMealRequestSchema,
} from "./nutrition";

describe("portionAmountSchema", () => {
  it("accepts a positive gram portion", () => {
    expect(
      portionAmountSchema.safeParse({ value: 180, unit: "GRAM" }).success,
    ).toBe(true);
  });

  it("rejects a negative portion", () => {
    expect(
      portionAmountSchema.safeParse({ value: -10, unit: "GRAM" }).success,
    ).toBe(false);
  });

  it("rejects a zero portion", () => {
    expect(
      portionAmountSchema.safeParse({ value: 0, unit: "GRAM" }).success,
    ).toBe(false);
  });

  it("rejects an unknown unit", () => {
    expect(
      portionAmountSchema.safeParse({ value: 10, unit: "LITRE" }).success,
    ).toBe(false);
  });
});

describe("nutritionScanRequestSchema", () => {
  it("accepts a known meal type", () => {
    expect(
      nutritionScanRequestSchema.safeParse({ mealType: "LUNCH" }).success,
    ).toBe(true);
  });

  it("rejects an unknown meal type", () => {
    expect(
      nutritionScanRequestSchema.safeParse({ mealType: "BRUNCH" }).success,
    ).toBe(false);
  });
});

describe("createMealRequestSchema", () => {
  const food = {
    name: "Cơm trắng",
    amount: { value: 180, unit: "GRAM" },
    grams: 180,
  };

  it("accepts a meal with foods", () => {
    expect(
      createMealRequestSchema.safeParse({ type: "LUNCH", foods: [food] })
        .success,
    ).toBe(true);
  });

  it("rejects a meal without foods", () => {
    expect(
      createMealRequestSchema.safeParse({ type: "LUNCH", foods: [] }).success,
    ).toBe(false);
  });

  it("rejects a food with a zero gram portion", () => {
    expect(
      createMealRequestSchema.safeParse({
        type: "LUNCH",
        foods: [{ ...food, grams: 0 }],
      }).success,
    ).toBe(false);
  });

  it("rejects an unknown nutrition source", () => {
    expect(
      createMealRequestSchema.safeParse({
        type: "LUNCH",
        foods: [{ ...food, source: "MODEL_MADE_UP" }],
      }).success,
    ).toBe(false);
  });

  it("rejects a consumedAt that is not an ISO timestamp", () => {
    expect(
      createMealRequestSchema.safeParse({
        type: "LUNCH",
        foods: [food],
        consumedAt: "yesterday",
      }).success,
    ).toBe(false);
  });
});

describe("updateMealRequestSchema", () => {
  it("accepts an empty update", () => {
    expect(updateMealRequestSchema.safeParse({}).success).toBe(true);
  });

  it("rejects an update with an empty food list", () => {
    expect(updateMealRequestSchema.safeParse({ foods: [] }).success).toBe(
      false,
    );
  });
});

describe("recommendationRequestSchema", () => {
  it("accepts a request with a budget and a time limit", () => {
    expect(
      recommendationRequestSchema.safeParse({
        mealType: "DINNER",
        budgetAmount: 60000,
        maxTimeMinutes: 20,
      }).success,
    ).toBe(true);
  });

  it("rejects a negative budget", () => {
    expect(
      recommendationRequestSchema.safeParse({
        mealType: "DINNER",
        budgetAmount: -1,
      }).success,
    ).toBe(false);
  });

  it("rejects a time limit above the maximum", () => {
    expect(
      recommendationRequestSchema.safeParse({
        mealType: "DINNER",
        maxTimeMinutes: 500,
      }).success,
    ).toBe(false);
  });
});

describe("mealPlanRequestSchema", () => {
  it("accepts a weekly plan", () => {
    expect(
      mealPlanRequestSchema.safeParse({
        period: "WEEK",
        budgetAmount: 700000,
        meals: ["BREAKFAST", "LUNCH", "DINNER"],
      }).success,
    ).toBe(true);
  });

  it("rejects a plan without meals", () => {
    expect(
      mealPlanRequestSchema.safeParse({ period: "WEEK", meals: [] }).success,
    ).toBe(false);
  });

  it("rejects an unknown period", () => {
    expect(
      mealPlanRequestSchema.safeParse({ period: "MONTH", meals: ["LUNCH"] })
        .success,
    ).toBe(false);
  });
});

describe("mealPlanReplaceRequestSchema", () => {
  it("accepts a known replacement reason", () => {
    expect(
      mealPlanReplaceRequestSchema.safeParse({ reason: "TOO_EXPENSIVE" })
        .success,
    ).toBe(true);
  });

  it("rejects an unknown replacement reason", () => {
    expect(
      mealPlanReplaceRequestSchema.safeParse({ reason: "BORED" }).success,
    ).toBe(false);
  });
});
