import { describe, expect, it } from "vitest";

import {
  createMemoryHealthRepository,
  createMemoryOnboardingRepository,
} from "../../../test/fakes/memory";

import { NutritionTargetService } from "./target.service";

const NOW = "2026-11-20T09:00:00.000Z";

/**
 * Give a user a plan with a nutrition target.
 */
async function withPlan(userId = "user-1") {
  const onboardingRepository = createMemoryOnboardingRepository();

  await onboardingRepository.createInitialPlan({
    id: `plan-${userId}`,
    userId,
    data: {
      goal: "LOSE_FAT",
      nutrition: {
        dailyCalories: 1800,
        proteinGrams: 130,
        fatGrams: 55,
        carbohydrateGrams: 185,
      },
      training: {
        daysPerWeek: 3,
        sessionMinutes: 45,
        focus: [],
        weeklySplit: [],
      },
      movement: { dailySteps: 8000 },
      generatedAt: NOW,
    },
    now: NOW,
  });

  return onboardingRepository;
}

describe("the nutrition target", () => {
  it("falls back to the plan when the user has no snapshot", async () => {
    const onboardingRepository = await withPlan();
    const service = new NutritionTargetService(onboardingRepository);

    const target = await service.getTarget("user-1", "2026-11-20");

    expect(target?.calories).toBe(1800);
    expect(target?.proteinGrams).toBe(130);
    expect(target?.effectiveDate).toBe("2026-11-20");
  });

  it("has no target for a user who has no plan", async () => {
    const onboardingRepository = createMemoryOnboardingRepository();
    const service = new NutritionTargetService(onboardingRepository);

    expect(await service.getTarget("user-1", "2026-11-20")).toBeNull();
  });

  it("reads the target of the latest snapshot", async () => {
    const onboardingRepository = await withPlan();
    const healthRepository = createMemoryHealthRepository();

    await healthRepository.saveSnapshot({
      id: "snapshot-1",
      userId: "user-1",
      date: "2026-11-20",
      timezone: "Asia/Ho_Chi_Minh",
      nutritionTarget: {
        calories: 1943,
        proteinGrams: 130,
        fatGrams: 59,
        carbohydrateGrams: 200,
      },
      bodyState: null,
      recovery: "GOOD",
      load: null,
      dailySteps: 8000,
      missingInputs: [],
      computedAt: NOW,
    });

    const service = new NutritionTargetService(
      onboardingRepository,
      healthRepository,
    );

    const target = await service.getTarget("user-1", "2026-11-20");

    expect(target?.calories).toBe(1943);
    expect(target?.fatGrams).toBe(59);
  });

  it("falls back to the plan when the snapshot has no target", async () => {
    const onboardingRepository = await withPlan();
    const healthRepository = createMemoryHealthRepository();

    await healthRepository.saveSnapshot({
      id: "snapshot-1",
      userId: "user-1",
      date: "2026-11-20",
      timezone: "Asia/Ho_Chi_Minh",
      nutritionTarget: null,
      bodyState: null,
      recovery: null,
      load: null,
      dailySteps: null,
      missingInputs: ["nutrition_target"],
      computedAt: NOW,
    });

    const service = new NutritionTargetService(
      onboardingRepository,
      healthRepository,
    );

    const target = await service.getTarget("user-1", "2026-11-20");

    expect(target?.calories).toBe(1800);
  });
});
