import { describe, expect, it } from "vitest";

import { createMemoryNutritionRepository } from "../../../../test/fakes/memory";
import { createMemoryOnboardingRepository } from "../../../../test/fakes/memory";
import { MealService } from "./meal.service";
import { NutritionDiaryService } from "./nutrition-diary.service";
import { MealPlanService } from "../planning/meal-plan.service";
import { NutritionTargetService } from "../target.service";

/**
 * The tests of the diary of the day.
 *
 * The diary is what the nutrition home shows. The tests read the three
 * things the screen decides on: the slot of the day, the state of the plan
 * and the foods the user ate recently.
 */
function createDiary(
  options: {
    now?: string;
    timeZone?: string;
  } = {},
) {
  const repository = createMemoryNutritionRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const targetService = new NutritionTargetService(onboardingRepository);
  const now = () => new Date(options.now ?? "2026-11-12T09:00:00.000Z");

  const mealService = new MealService({
    repository,
    targetService,
    now,
  });

  const planService = new MealPlanService({
    repository,
    onboardingRepository,
    targetService,
    now,
  });

  const service = new NutritionDiaryService({
    mealService,
    planService,
    now,
    timeZone: options.timeZone ?? "Asia/Ho_Chi_Minh",
  });

  return { repository, mealService, planService, service };
}

const rice = {
  foodId: "rice-white-cooked",
  name: "Cơm trắng",
  amount: { value: 180, unit: "GRAM" as const },
  grams: 180,
};

describe("NutritionDiaryService.getDiary", () => {
  it("names the slot the day expects right now", async () => {
    const { service, mealService } = createDiary({
      now: "2026-11-12T04:00:00.000Z",
    });

    // 11:00 in Vietnam: the day asks for a lunch.
    const diary = await service.getDiary("user-1", "2026-11-12");

    expect(diary.expectedSlot).toBe("LUNCH");
    expect(diary.remainingSlots).toEqual(["LUNCH", "DINNER"]);
    expect(mealService).toBeDefined();
  });

  it("moves to the next slot when the meal of the hour is already logged", async () => {
    const { service, mealService } = createDiary({
      now: "2026-11-12T04:00:00.000Z",
    });

    await mealService.createManual("user-1", {
      type: "LUNCH",
      foods: [rice],
      consumedAt: "2026-11-12T04:00:00.000Z",
    });

    const diary = await service.getDiary("user-1", "2026-11-12");

    expect(diary.expectedSlot).toBe("DINNER");
    expect(diary.remainingSlots).toEqual(["DINNER"]);
  });

  it("returns the meals of the day and their nutrition", async () => {
    const { service, mealService } = createDiary({
      now: "2026-11-12T04:00:00.000Z",
    });

    await mealService.createManual("user-1", {
      type: "LUNCH",
      foods: [rice],
      consumedAt: "2026-11-12T04:00:00.000Z",
    });

    const diary = await service.getDiary("user-1", "2026-11-12");

    expect(diary.meals).toHaveLength(1);
    expect(diary.consumed.calories).toBe(234);
  });

  it("offers the foods the user ate recently", async () => {
    const { service, mealService } = createDiary({
      now: "2026-11-12T04:00:00.000Z",
    });

    await mealService.createManual("user-1", {
      type: "LUNCH",
      foods: [rice],
      consumedAt: "2026-11-11T04:00:00.000Z",
    });

    const diary = await service.getDiary("user-1", "2026-11-12");

    expect(diary.recentFoods).toHaveLength(1);
    expect(diary.recentFoods[0]?.name).toBe("Cơm trắng");
    expect(diary.recentFoods[0]?.grams).toBe(180);
  });

  it("has no plan when the user never built one", async () => {
    const { service } = createDiary();

    const diary = await service.getDiary("user-1", "2026-11-12");

    expect(diary.plan).toBeNull();
  });

  it("counts the dishes of the day the user already ate", async () => {    const { service, mealService, repository } = createDiary({
      now: "2026-11-12T04:00:00.000Z",
    });

    await repository.createMealPlan({
      id: "plan-1",
      userId: "user-1",
      period: "DAY",
      budgetAmount: null,
      currency: "VND",
      requestHash: "hash-1",
      meals: [
        {
          dayIndex: 0,
          mealType: "LUNCH",
          curatedMealId: "rice-white-cooked",
          name: "Cơm trắng",
          nameEn: "White rice",
          nutrition: {
            calories: 234,
            protein: 4.4,
            carbohydrates: 50,
            fat: 0.6,
            fiber: 0.6,
          },
          priceAmount: 12000,
          priceSource: "CURATED_ESTIMATE",
          priceObservedAt: null,
          prepMinutes: 15,
          completed: false,
          completedMealId: null,
          position: 0,
        },
      ],
      now: "2026-11-12T04:00:00.000Z",
    });

    await mealService.createManual("user-1", {
      type: "LUNCH",
      foods: [rice],
      consumedAt: "2026-11-12T04:00:00.000Z",
    });

    const diary = await service.getDiary("user-1", "2026-11-12");

    expect(diary.plan?.total).toBe(1);
    expect(diary.plan?.eaten).toBe(1);
    expect(diary.plan?.isComplete).toBe(true);
  });

  it("places a meal of midnight in the day of the user", async () => {
    const { service, mealService } = createDiary({
      now: "2026-11-12T04:00:00.000Z",
    });

    // 17:00 UTC is midnight of the next day in Vietnam.
    await mealService.createManual("user-1", {
      type: "DINNER",
      foods: [rice],
      consumedAt: "2026-11-11T17:00:00.000Z",
    });

    const inVietnam = await service.getDiary(
      "user-1",
      "2026-11-12",
      "Asia/Ho_Chi_Minh",
    );
    const inUtc = await service.getDiary("user-1", "2026-11-12", "UTC");

    expect(inVietnam.meals).toHaveLength(1);
    expect(inVietnam.consumed.calories).toBe(234);
    expect(inUtc.meals).toHaveLength(0);
    expect(inUtc.consumed.calories).toBe(0);
  });

  it("names the slot of the hour of the user", async () => {
    const { service } = createDiary({
      // Midnight of the 13th in Vietnam.
      now: "2026-11-12T17:00:00.000Z",
    });

    const inVietnam = await service.getDiary(
      "user-1",
      "2026-11-13",
      "Asia/Ho_Chi_Minh",
    );
    const inUtc = await service.getDiary("user-1", "2026-11-12", "UTC");

    // Midnight is outside every slot, while 17:00 in UTC is the dinner.
    expect(inVietnam.expectedSlot).toBeNull();
    expect(inUtc.expectedSlot).toBe("DINNER");
  });
});
