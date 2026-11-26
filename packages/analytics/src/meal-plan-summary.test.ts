import { describe, expect, it } from "vitest";

import type { MealPlan, NutritionTarget } from "@aivo/types";

import { mealPlanSummary } from "./meal-plan-summary";

const target: NutritionTarget = {
  calories: 2265,
  proteinGrams: 138,
  carbohydrateGrams: 220,
  fatGrams: 55,
  fiberGrams: 30,
  effectiveDate: "2026-11-20",
};

/**
 * A day of a plan.
 */
function dayOf(
  dayIndex: number,
  calories: number,
  protein: number,
  cost: number,
  completed = 0,
): MealPlan["days"][number] {
  return {
    date: `2026-11-${String(20 + dayIndex).padStart(2, "0")}`,
    dayIndex,
    nutrition: {
      calories,
      protein,
      carbohydrates: 200,
      fat: 50,
      fiber: 20,
    },
    estimatedCost: cost,
    prepMinutes: 40,
    meals: Array.from({ length: completed }, (_, index) => ({
      id: `meal-${dayIndex}-${index}`,
      mealType: "LUNCH" as const,
      dayIndex,
      name: "Phở bò",
      nameEn: "Beef pho",
      nutrition: {
        calories,
        protein,
        carbohydrates: 200,
        fat: 50,
        fiber: 20,
      },
      price: {
        amount: cost,
        currency: "VND" as const,
        source: "CURATED_ESTIMATE" as const,
        observedAt: "2026-11-01",
      },
      prepMinutes: 20,
      completed: true,
      completedMealId: null,
      image: null,
    })),
  };
}

function planOf(
  period: "DAY" | "WEEK",
  days: MealPlan["days"],
  budgetAmount: number | null = null,
): MealPlan {
  return {
    id: "plan-1",
    userId: "user-1",
    period,
    budgetAmount,
    currency: "VND",
    days,
    createdAt: "2026-11-20T09:00:00.000Z",
  };
}

describe("mealPlanSummary", () => {
  it("measures the plan of a week against seven times the daily target", () => {
    const days = Array.from({ length: 7 }, (_, index) =>
      dayOf(index, 2265, 138, 100000),
    );

    const summary = mealPlanSummary(planOf("WEEK", days, 700000), target);

    expect(summary.energy?.ratio).toBe(1);
    expect(summary.energy?.remaining).toBe(0);
    expect(summary.protein?.ratio).toBe(1);
    expect(summary.days).toBe(7);
  });

  it("reports the part of the target that is still missing", () => {
    const days = Array.from({ length: 7 }, (_, index) =>
      dayOf(index, 1000, 60, 50000),
    );

    const summary = mealPlanSummary(planOf("WEEK", days, 700000), target);

    expect(summary.energy?.target).toBe(2265 * 7);
    expect(summary.energy?.remaining).toBe(2265 * 7 - 7000);
    expect(summary.energy?.ratio).toBeCloseTo(7000 / (2265 * 7), 6);
  });

  it("measures the plan of a day against the daily target", () => {
    const summary = mealPlanSummary(
      planOf("DAY", [dayOf(0, 1132, 69, 85000)]),
      target,
    );

    expect(summary.energy?.target).toBe(2265);
    expect(summary.energy?.ratio).toBeCloseTo(1132 / 2265, 6);
    expect(summary.protein?.ratio).toBeCloseTo(69 / 138, 6);
  });

  it("measures the cost against the budget of the period", () => {
    const days = Array.from({ length: 7 }, (_, index) =>
      dayOf(index, 2000, 120, 100000),
    );

    const summary = mealPlanSummary(planOf("WEEK", days, 700000), target);

    expect(summary.cost?.target).toBe(700000);
    expect(summary.cost?.ratio).toBe(1);
    expect(summary.cost?.remaining).toBe(0);
  });

  it("has no progress without a target", () => {
    const summary = mealPlanSummary(
      planOf("DAY", [dayOf(0, 1132, 69, 85000)]),
      null,
    );

    expect(summary.energy).toBeNull();
    expect(summary.protein).toBeNull();
  });

  it("has no progress without a budget", () => {
    const summary = mealPlanSummary(
      planOf("DAY", [dayOf(0, 1132, 69, 85000)]),
      target,
    );

    expect(summary.cost).toBeNull();
  });

  it("describes the day that is open", () => {
    const summary = mealPlanSummary(
      planOf("WEEK", [
        dayOf(0, 1070, 63, 85000, 1),
        dayOf(1, 2240, 92, 88000, 3),
      ]),
      target,
    );

    expect(summary.dayCalories).toBe(1070);
    expect(summary.dayProtein).toBe(63);
    expect(summary.dayCost).toBe(85000);
    expect(summary.dayMeals).toBe(1);
    expect(summary.dayEaten).toBe(1);
  });

  it("describes a user without a plan", () => {
    const summary = mealPlanSummary(null, target);

    expect(summary.days).toBe(0);
    expect(summary.dayCalories).toBe(0);
    expect(summary.energy?.ratio).toBe(0);
  });

  it("never lets a ratio go past one", () => {
    const summary = mealPlanSummary(
      planOf("DAY", [dayOf(0, 9000, 900, 900000)]),
      target,
    );

    expect(summary.energy?.ratio).toBe(1);
    expect(summary.protein?.ratio).toBe(1);
  });
});
