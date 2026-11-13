import { describe, expect, it } from "vitest";

import {
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
} from "../../../../test/fakes/memory";
import { MealPlanService } from "./meal-plan.service";
import { NutritionTargetService } from "../target.service";

function createService() {
  const repository = createMemoryNutritionRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const targetService = new NutritionTargetService(onboardingRepository);

  const service = new MealPlanService({
    repository,
    onboardingRepository,
    targetService,
    now: () => new Date("2026-11-12T09:00:00.000Z"),
  });

  return { repository, onboardingRepository, service, targetService };
}

async function seedTarget(context: ReturnType<typeof createService>) {
  await context.onboardingRepository.createInitialPlan({
    id: "plan-1",
    userId: "user-1",
    data: {
      goal: "LOSE_FAT",
      nutrition: {
        dailyCalories: 1840,
        proteinGrams: 120,
        fatGrams: 60,
        carbohydrateGrams: 210,
      },
      training: {
        daysPerWeek: 4,
        sessionMinutes: 45,
        focus: [],
        weeklySplit: [],
      },
      movement: { dailySteps: 8000 },
      generatedAt: "2026-11-12T09:00:00.000Z",
    },
    now: "2026-11-12T09:00:00.000Z",
  });
}

describe("MealPlanService.create", () => {
  it("reports that there is no target yet", async () => {
    const { service } = createService();

    const failure = await service
      .create("user-1", { period: "DAY", meals: ["LUNCH"] })
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe("NUTRITION_NO_TARGET");
  });

  it("builds a weekly plan with the requested meals", async () => {
    const context = createService();
    await seedTarget(context);

    const plan = await context.service.create("user-1", {
      period: "WEEK",
      meals: ["BREAKFAST", "LUNCH", "DINNER"],
    });

    expect(plan.period).toBe("WEEK");
    expect(plan.days).toHaveLength(7);
    for (const day of plan.days) {
      expect(day.meals).toHaveLength(3);
      expect(day.meals.map((meal) => meal.mealType)).toEqual([
        "BREAKFAST",
        "LUNCH",
        "DINNER",
      ]);
    }
  });

  it("keeps the plan inside the budget", async () => {
    const context = createService();
    await seedTarget(context);

    const plan = await context.service.create("user-1", {
      period: "WEEK",
      meals: ["BREAKFAST", "LUNCH", "DINNER"],
      budgetAmount: 700000,
    });

    const total = plan.days.reduce((sum, day) => sum + day.estimatedCost, 0);
    expect(total).toBeLessThanOrEqual(700000);
  });

  it("reports an explainable conflict when the budget is too small", async () => {
    const context = createService();
    await seedTarget(context);

    const failure = await context.service
      .create("user-1", {
        period: "WEEK",
        meals: ["BREAKFAST", "LUNCH", "DINNER"],
        budgetAmount: 1000,
      })
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe(
      "NUTRITION_PLAN_INFEASIBLE",
    );
    expect((failure as Error).message).toContain("budget");
  });

  it("is idempotent for the same request", async () => {
    const context = createService();
    await seedTarget(context);

    const first = await context.service.create("user-1", {
      period: "DAY",
      meals: ["LUNCH"],
    });
    const second = await context.service.create("user-1", {
      period: "DAY",
      meals: ["LUNCH"],
    });

    expect(second.id).toBe(first.id);
  });

  it("does not let one user read the plan of another user", async () => {
    const context = createService();
    await seedTarget(context);
    const plan = await context.service.create("user-1", {
      period: "DAY",
      meals: ["LUNCH"],
    });

    const failure = await context.service
      .get("user-2", plan.id)
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe(
      "NUTRITION_PLAN_NOT_FOUND",
    );
  });

  it("never plans a dish that contains an allergen the user reported", async () => {
    const context = createService();
    await seedTarget(context);
    await context.onboardingRepository.saveProfile({
      userId: "user-1",
      status: "COMPLETED",
      currentStep: "REVIEW",
      data: { dietaryRestrictions: ["pork"] },
      dismissed: false,
      now: "2026-11-12T09:00:00.000Z",
    });

    const plan = await context.service.create("user-1", {
      period: "DAY",
      meals: ["BREAKFAST", "LUNCH", "DINNER"],
    });

    for (const day of plan.days) {
      for (const meal of day.meals) {
        expect(meal.name.toLowerCase()).not.toContain("thịt");
      }
    }
  });
});

describe("MealPlanService.replace", () => {
  it("replaces a meal with another dish that fits", async () => {
    const context = createService();
    await seedTarget(context);
    const plan = await context.service.create("user-1", {
      period: "DAY",
      meals: ["LUNCH"],
    });

    const mealId = plan.days[0]!.meals[0]!.id;
    const updated = await context.service.replace(
      "user-1",
      plan.id,
      mealId,
      "SOMETHING_ELSE",
    );

    expect(updated.days[0]!.meals).toHaveLength(1);
    expect(updated.days[0]!.meals[0]!.nutrition.calories).toBeGreaterThan(0);
  });

  it("keeps the replacement inside the budget", async () => {
    const context = createService();
    await seedTarget(context);
    const plan = await context.service.create("user-1", {
      period: "DAY",
      meals: ["LUNCH"],
      budgetAmount: 30000,
    });

    const mealId = plan.days[0]!.meals[0]!.id;
    const updated = await context.service.replace(
      "user-1",
      plan.id,
      mealId,
      "TOO_EXPENSIVE",
    );

    expect(updated.days[0]!.estimatedCost).toBeLessThanOrEqual(30000);
  });

  it("reports a meal of another plan as missing", async () => {
    const context = createService();
    await seedTarget(context);
    const plan = await context.service.create("user-1", {
      period: "DAY",
      meals: ["LUNCH"],
    });

    const failure = await context.service
      .replace("user-1", plan.id, "meal_missing", "SOMETHING_ELSE")
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe(
      "NUTRITION_PLAN_NOT_FOUND",
    );
  });
});

describe("MealPlanService.complete", () => {
  it("marks the planned meal as eaten", async () => {
    const context = createService();
    await seedTarget(context);
    const plan = await context.service.create("user-1", {
      period: "DAY",
      meals: ["LUNCH"],
    });

    const mealId = plan.days[0]!.meals[0]!.id;
    const updated = await context.service.complete(
      "user-1",
      plan.id,
      mealId,
      null,
    );

    expect(updated.days[0]!.meals[0]!.completed).toBe(true);
    expect(updated.days[0]!.meals[0]!.completedMealId).toBeNull();
  });

  it("records what the user actually ate", async () => {
    const context = createService();
    await seedTarget(context);
    const plan = await context.service.create("user-1", {
      period: "DAY",
      meals: ["LUNCH"],
    });

    const meal = await context.repository.saveMeal({
      id: "meal-1",
      userId: "user-1",
      type: "LUNCH",
      consumedAt: "2026-11-12T12:00:00.000Z",
      source: "MANUAL",
      scanId: null,
      nutrition: {
        calories: 500,
        protein: 30,
        carbohydrates: 50,
        fat: 15,
        fiber: 5,
      },
      foods: [],
      now: "2026-11-12T12:00:00.000Z",
    });

    const mealId = plan.days[0]!.meals[0]!.id;
    const updated = await context.service.complete(
      "user-1",
      plan.id,
      mealId,
      meal.id,
    );

    expect(updated.days[0]!.meals[0]!.completed).toBe(true);
    expect(updated.days[0]!.meals[0]!.completedMealId).toBe("meal-1");
  });

  it("refuses to complete a meal of another user", async () => {
    const context = createService();
    await seedTarget(context);
    const plan = await context.service.create("user-1", {
      period: "DAY",
      meals: ["LUNCH"],
    });

    const failure = await context.service
      .complete("user-2", plan.id, plan.days[0]!.meals[0]!.id, null)
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe(
      "NUTRITION_PLAN_NOT_FOUND",
    );
  });
});
