import { describe, expect, it } from "vitest";

import type { Meal, MealPlan, MealPlanDay } from "@aivo/types";

import { dayOfPlan, mealPlanDayState } from "./meal-plan-state";

/**
 * A meal of the diary.
 */
function meal(type: Meal["type"], id = "meal-1"): Meal {
  return {
    id,
    userId: "user-1",
    type,
    consumedAt: "2026-11-24T04:00:00.000Z",
    foods: [],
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
    createdAt: "2026-11-24T04:00:00.000Z",
  };
}

/**
 * A day of a plan.
 */
function planDay(
  date: string,
  meals: { mealType: MealPlanDay["meals"][number]["mealType"]; completed: boolean }[],
): MealPlanDay {
  return {
    date,
    dayIndex: 0,
    meals: meals.map((entry, index) => ({
      id: `planned-${index}`,
      mealType: entry.mealType,
      dayIndex: 0,
      name: `Dish ${index}`,
      nameEn: null,
      nutrition: {
        calories: 500,
        protein: 30,
        carbohydrates: 60,
        fat: 15,
        fiber: 3,
      },
      price: null,
      prepMinutes: 20,
      completed: entry.completed,
      completedMealId: null,
      image: null,
    })),
    nutrition: {
      calories: 500 * meals.length,
      protein: 30 * meals.length,
      carbohydrates: 60 * meals.length,
      fat: 15 * meals.length,
      fiber: 3 * meals.length,
    },
    estimatedCost: 0,
    prepMinutes: 20 * meals.length,
  };
}

function plan(day: MealPlanDay): MealPlan {
  return {
    id: "plan-1",
    userId: "user-1",
    period: "DAY",
    budgetAmount: null,
    currency: "VND",
    days: [day],
    createdAt: "2026-11-24T04:00:00.000Z",
  };
}

describe("the day of a plan", () => {
  it("finds the day that matches the date", () => {
    const days = [planDay("2026-11-24", [])];
    const weekly: MealPlan = { ...plan(days[0]!), days };

    expect(dayOfPlan(weekly, "2026-11-24")?.date).toBe("2026-11-24");
  });

  it("falls back to the first day when the plan carries no date", () => {
    const day = planDay("", [
      { mealType: "BREAKFAST", completed: false },
    ]);

    expect(dayOfPlan(plan(day), "2026-11-24")).not.toBeNull();
  });

  it("reports no day when the plan is empty", () => {
    const empty: MealPlan = { ...plan(planDay("", [])), days: [] };

    expect(dayOfPlan(empty, "2026-11-24")).toBeNull();
  });
});

describe("the state of the meal plan of the day", () => {
  it("reports no plan", () => {
    const state = mealPlanDayState(null, "2026-11-24", []);

    expect(state.isEmpty).toBe(true);
    expect(state.total).toBe(0);
    expect(state.eaten).toBe(0);
  });

  it("counts the dishes the day proposes", () => {
    const day = planDay("2026-11-24", [
      { mealType: "BREAKFAST", completed: false },
      { mealType: "LUNCH", completed: false },
      { mealType: "DINNER", completed: false },
    ]);

    const state = mealPlanDayState(plan(day), "2026-11-24", []);

    expect(state.total).toBe(3);
    expect(state.eaten).toBe(0);
    expect(state.isEmpty).toBe(false);
    expect(state.isComplete).toBe(false);
  });

  it("counts a dish the user marked as eaten", () => {
    const day = planDay("2026-11-24", [
      { mealType: "BREAKFAST", completed: true },
      { mealType: "LUNCH", completed: false },
    ]);

    const state = mealPlanDayState(plan(day), "2026-11-24", []);

    expect(state.eaten).toBe(1);
  });

  it("counts a dish the user ate without marking it", () => {
    const day = planDay("2026-11-24", [
      { mealType: "BREAKFAST", completed: false },
      { mealType: "LUNCH", completed: false },
    ]);

    const state = mealPlanDayState(
      plan(day),
      "2026-11-24",
      [meal("BREAKFAST")],
    );

    expect(state.eaten).toBe(1);
  });

  it("reports the day as complete when every dish is eaten", () => {
    const day = planDay("2026-11-24", [
      { mealType: "BREAKFAST", completed: true },
      { mealType: "LUNCH", completed: true },
    ]);

    const state = mealPlanDayState(plan(day), "2026-11-24", []);

    expect(state.isComplete).toBe(true);
    expect(state.eaten).toBe(2);
  });

  it("never reports an empty day as complete", () => {
    const day = planDay("2026-11-24", []);

    const state = mealPlanDayState(plan(day), "2026-11-24", []);

    expect(state.isEmpty).toBe(true);
    expect(state.isComplete).toBe(false);
  });
});
