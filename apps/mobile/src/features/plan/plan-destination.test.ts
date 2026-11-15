import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";

/**
 * The Plan destination.
 *
 * The Plan answers the question "what should I do?". The destination opens
 * with the goal of the day, the plan of the day and the meal plan of the
 * day, and the streak follows, because the plan of the day is decided by how
 * the streak stands.
 */
const PLAN = "src/app/(tabs)/plan/index.tsx";
const GOAL = "src/features/plan/components/goal-of-day.tsx";
const PLAN_OF_DAY = "src/features/plan/components/plan-of-day.tsx";
const MEAL_PLAN = "src/features/plan/components/meal-plan-of-day.tsx";

describe("the Plan destination", () => {
  it("shows the goal of the day", () => {
    const plan = readFileSync(join(process.cwd(), PLAN), "utf8");
    const goal = readFileSync(join(process.cwd(), GOAL), "utf8");

    expect(plan).toContain("GoalOfDay");
    expect(goal).toContain("useMissions");
  });

  it("shows the plan of the day, built by the server", () => {
    const plan = readFileSync(join(process.cwd(), PLAN), "utf8");
    const day = readFileSync(join(process.cwd(), PLAN_OF_DAY), "utf8");

    expect(plan).toContain("PlanOfDay");
    expect(day).toContain("useScheduleToday");
  });

  it("shows the meal plan of the day", () => {
    const plan = readFileSync(join(process.cwd(), PLAN), "utf8");
    const mealPlan = readFileSync(join(process.cwd(), MEAL_PLAN), "utf8");

    expect(plan).toContain("MealPlanOfDay");
    expect(mealPlan).toContain("listMealPlans");
  });

  it("shows the streak", () => {
    const plan = readFileSync(join(process.cwd(), PLAN), "utf8");

    expect(plan).toContain("StreakCard");
  });
});

describe("the copy of the Plan destination", () => {
  it("has an English sentence", () => {
    expect(en["plan.title"]).toBe("Plan");
    expect(en["plan.goal.title"]).toBe("TODAY'S GOAL");
    expect(en["plan.today.title"]).toBe("TODAY'S PLAN");
  });

  it("has a Vietnamese sentence", () => {
    expect(vi["plan.title"]).toBe("Kế hoạch");
    expect(vi["plan.goal.title"]).toBe("MỤC TIÊU HÔM NAY");
    expect(vi["plan.today.title"]).toBe("KẾ HOẠCH HÔM NAY");
  });
});
