import { describe, expect, it } from "vitest";

import { createMemoryNutritionRepository } from "../../../../test/fakes/memory";
import { createMemoryOnboardingRepository } from "../../../../test/fakes/memory";
import { MealService } from "./meal.service";
import { NutritionTargetService } from "../target.service";
import type { MealFoodInput, MealFeatureGuard } from "./meal.service";
import type { MealPhotoStore } from "../scan/meal-photo.store";
import type {
  MealNutritionReestimator,
  ReestimatedFood,
} from "../scan/meal-reestimation.provider";

function createService(
  overrides: {
    photoStore?: MealPhotoStore | null;
    reestimator?: MealNutritionReestimator | null;
    guard?: MealFeatureGuard | null;
  } = {},
) {
  const repository = createMemoryNutritionRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const targetService = new NutritionTargetService(onboardingRepository);
  const triggers: { userId: string; trigger: string }[] = [];

  const service = new MealService({
    repository,
    targetService,
    now: () => new Date("2026-11-12T09:00:00.000Z"),
    photoStore: overrides.photoStore ?? null,
    reestimator: overrides.reestimator ?? null,
    guard: overrides.guard ?? null,
    healthSnapshot: {
      recomputeQuietly: async (userId, trigger) => {
        triggers.push({ userId, trigger });
      },
    },
  });

  return {
    repository,
    onboardingRepository,
    service,
    targetService,
    triggers,
  };
}

const rice: MealFoodInput = {
  foodId: "rice-white-cooked",
  name: "Cơm trắng",
  amount: { value: 180, unit: "GRAM" },
  grams: 180,
};

const pork: MealFoodInput = {
  foodId: "pork-grilled-sliced",
  name: "Thịt heo nướng",
  amount: { value: 120, unit: "GRAM" },
  grams: 120,
};

describe("MealService.createManual", () => {
  it("logs a meal whose nutrition is the sum of its foods", async () => {
    const { service } = createService();

    const meal = await service.createManual("user-1", {
      type: "LUNCH",
      foods: [rice, pork],
    });

    expect(meal.type).toBe("LUNCH");
    expect(meal.source).toBe("MANUAL");
    expect(meal.foods).toHaveLength(2);
    expect(meal.nutrition.calories).toBe(234 + 288);
    expect(meal.nutrition.protein).toBe(31.3);
  });

  it("recomputes the health state right after the meal", async () => {
    const { service, triggers } = createService();

    await service.createManual("user-1", {
      type: "LUNCH",
      foods: [rice, pork],
    });

    expect(triggers).toEqual([
      { userId: "user-1", trigger: "MEAL_LOGGED" },
    ]);
  });

  it("rejects a meal without foods", async () => {
    const { service } = createService();

    const failure = await service
      .createManual("user-1", { type: "LUNCH", foods: [] })
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe("INVALID_REQUEST");
  });

  it("does not invent nutrition for a food the library does not know", async () => {
    const { service } = createService();

    const meal = await service.createManual("user-1", {
      type: "LUNCH",
      foods: [
        { name: "món lạ", amount: { value: 200, unit: "GRAM" }, grams: 200 },
      ],
    });

    expect(meal.foods[0]!.source).toBe("USER_ENTERED");
    expect(meal.nutrition.calories).toBe(0);
  });
});

describe("MealService.update", () => {
  it("recalculates the nutrition of the meal", async () => {
    const { service } = createService();
    const meal = await service.createManual("user-1", {
      type: "LUNCH",
      foods: [rice],
    });

    const updated = await service.update("user-1", meal.id, {
      type: "LUNCH",
      foods: [rice, pork],
    });

    expect(updated.nutrition.calories).toBe(234 + 288);
  });

  it("reports a meal of another user as missing", async () => {
    const { service } = createService();
    const meal = await service.createManual("user-1", {
      type: "LUNCH",
      foods: [rice],
    });

    const failure = await service
      .update("user-2", meal.id, { type: "LUNCH", foods: [rice] })
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe(
      "NUTRITION_MEAL_NOT_FOUND",
    );
  });
});

describe("MealService.delete", () => {
  it("removes the meal from the diary", async () => {
    const { service } = createService();
    const meal = await service.createManual("user-1", {
      type: "LUNCH",
      foods: [rice],
    });

    await service.delete("user-1", meal.id);

    const today = await service.getToday("user-1", "2026-11-12");
    expect(today.consumed.calories).toBe(0);
  });

  it("reports a meal of another user as missing", async () => {
    const { service } = createService();
    const meal = await service.createManual("user-1", {
      type: "LUNCH",
      foods: [rice],
    });

    const failure = await service
      .delete("user-2", meal.id)
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe(
      "NUTRITION_MEAL_NOT_FOUND",
    );
  });
});

describe("MealService.getToday", () => {
  it("sums the meals of the day", async () => {
    const { service } = createService();
    await service.createManual("user-1", {
      type: "BREAKFAST",
      consumedAt: "2026-11-12T07:00:00.000Z",
      foods: [rice],
    });
    await service.createManual("user-1", {
      type: "LUNCH",
      consumedAt: "2026-11-12T12:00:00.000Z",
      foods: [pork],
    });

    const today = await service.getToday("user-1", "2026-11-12");

    expect(today.consumed.calories).toBe(234 + 288);
    expect(today.consumed.calories).toBe(522);
  });

  it("does not count the meals of another day", async () => {
    const { service } = createService();
    await service.createManual("user-1", {
      type: "LUNCH",
      consumedAt: "2026-11-11T12:00:00.000Z",
      foods: [rice],
    });

    const today = await service.getToday("user-1", "2026-11-12");

    expect(today.consumed.calories).toBe(0);
  });

  it("does not count the meals of another user", async () => {
    const { service } = createService();
    await service.createManual("user-2", { type: "LUNCH", foods: [rice] });

    const today = await service.getToday("user-1", "2026-11-12");

    expect(today.consumed.calories).toBe(0);
  });

  it("reports no target when the user has no plan", async () => {
    const { service } = createService();

    const today = await service.getToday("user-1", "2026-11-12");

    expect(today.target).toBeNull();
    expect(today.remaining).toBeNull();
  });

  it("reports the remaining target of the day", async () => {
    const { service, onboardingRepository } = createService();
    await onboardingRepository.createInitialPlan({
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
    await service.createManual("user-1", {
      type: "LUNCH",
      consumedAt: "2026-11-12T12:00:00.000Z",
      foods: [rice],
    });

    const today = await service.getToday("user-1", "2026-11-12");

    expect(today.target?.calories).toBe(1840);
    expect(today.remaining?.calories).toBe(1840 - 234);
  });
});

describe("MealService.confirmScan", () => {
  it("logs the meal and marks the scan as confirmed", async () => {
    const { service, repository } = createService();
    const scan = await repository.createScan({
      id: "scan-1",
      userId: "user-1",
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 522,
        protein: 31.3,
        carbohydrates: 50.8,
        fat: 18.5,
        fiber: 0.7,
      },
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });

    const meal = await service.confirmScan("user-1", scan.id, [rice, pork]);

    expect(meal.source).toBe("SCAN");
    expect(meal.scanId).toBe("scan-1");
    expect(meal.nutrition.calories).toBe(522);

    const stored = await repository.findScanById("user-1", "scan-1");
    expect(stored?.status).toBe("CONFIRMED");
  });

  it("refuses to confirm the same scan twice", async () => {
    const { service, repository } = createService();
    const scan = await repository.createScan({
      id: "scan-1",
      userId: "user-1",
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
        fiber: 0,
      },
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });

    await service.confirmScan("user-1", scan.id, [rice]);
    const failure = await service
      .confirmScan("user-1", scan.id, [rice])
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe("INVALID_REQUEST");
  });

  it("does not let one user confirm the scan of another user", async () => {
    const { service, repository } = createService();
    const scan = await repository.createScan({
      id: "scan-1",
      userId: "user-1",
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
        fiber: 0,
      },
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });

    const failure = await service
      .confirmScan("user-2", scan.id, [rice])
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe(
      "NUTRITION_SCAN_NOT_FOUND",
    );
  });
});

describe("MealService and the photo of a meal", () => {
  it("keeps the photo of the scan on the meal", async () => {
    const { service, repository } = createService({
      photoStore: new InMemoryPhotoStore(),
    });
    const scan = await repository.createScan({
      id: "scan-1",
      userId: "user-1",
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 522,
        protein: 31.3,
        carbohydrates: 50.8,
        fat: 18.5,
        fiber: 0.7,
      },
      imageKey: "meals/user-1/scan-1.jpg",
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });

    const meal = await service.confirmScan("user-1", scan.id, [rice]);

    expect(meal.hasPhoto).toBe(true);
  });

  it("reads the photo of a meal of the user", async () => {
    const store = new InMemoryPhotoStore();
    const { service, repository } = createService({ photoStore: store });
    const scan = await repository.createScan({
      id: "scan-1",
      userId: "user-1",
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 522,
        protein: 31.3,
        carbohydrates: 50.8,
        fat: 18.5,
        fiber: 0.7,
      },
      imageKey: "meals/user-1/scan-1.jpg",
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });
    await store.put({
      userId: "user-1",
      mealId: "scan-1",
      bytes: new Uint8Array([1, 2, 3]),
      mediaType: "image/jpeg",
    });

    const meal = await service.confirmScan("user-1", scan.id, [rice]);
    const photo = await service.readPhoto("user-1", meal.id);

    expect(photo?.bytes).toEqual(new Uint8Array([1, 2, 3]));
    expect(photo?.mediaType).toBe("image/jpeg");
  });

  it("never reads the photo of a meal of another user", async () => {
    const store = new InMemoryPhotoStore();
    const { service, repository } = createService({ photoStore: store });
    const scan = await repository.createScan({
      id: "scan-1",
      userId: "user-1",
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 522,
        protein: 31.3,
        carbohydrates: 50.8,
        fat: 18.5,
        fiber: 0.7,
      },
      imageKey: "meals/user-1/scan-1.jpg",
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });
    await store.put({
      userId: "user-1",
      mealId: "scan-1",
      bytes: new Uint8Array([1, 2, 3]),
      mediaType: "image/jpeg",
    });

    const meal = await service.confirmScan("user-1", scan.id, [rice]);
    const photo = await service.readPhoto("user-2", meal.id);

    expect(photo).toBeNull();
  });

  it("has no photo for a meal the user entered by hand", async () => {
    const { service } = createService({ photoStore: new InMemoryPhotoStore() });

    const meal = await service.createManual("user-1", {
      type: "LUNCH",
      foods: [rice],
    });

    expect(meal.hasPhoto).toBe(false);
  });
});

describe("MealService and the recalculation of the nutrition", () => {
  it("records the estimate of the model next to the curated nutrition", async () => {
    const store = new InMemoryPhotoStore();
    const { service, repository } = createService({
      photoStore: store,
      reestimator: new StubReestimator([
        {
          per100g: {
            calories: 130,
            protein: 3,
            carbohydrates: 28,
            fat: 0.3,
            fiber: 0.4,
          },
          portionGrams: 200,
        },
      ]),
    });
    await store.put({
      userId: "user-1",
      mealId: "scan-1",
      bytes: new Uint8Array([1, 2, 3]),
      mediaType: "image/jpeg",
    });
    const scan = await repository.createScan({
      id: "scan-1",
      userId: "user-1",
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 522,
        protein: 31.3,
        carbohydrates: 50.8,
        fat: 18.5,
        fiber: 0.7,
      },
      imageKey: "meals/user-1/scan-1.jpg",
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });

    const meal = await service.confirmScan("user-1", scan.id, [rice]);

    // The curated nutrition stays the nutrition of the meal.
    expect(meal.nutrition.calories).toBe(234);
    expect(meal.aiNutrition?.calories).toBe(260);
  });

  it("keeps the curated nutrition when the model is not available", async () => {
    const { service, repository } = createService({
      photoStore: new InMemoryPhotoStore(),
      reestimator: new StubReestimator(null),
    });
    const scan = await repository.createScan({
      id: "scan-1",
      userId: "user-1",
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 522,
        protein: 31.3,
        carbohydrates: 50.8,
        fat: 18.5,
        fiber: 0.7,
      },
      imageKey: "meals/user-1/scan-1.jpg",
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });

    const meal = await service.confirmScan("user-1", scan.id, [rice]);

    expect(meal.nutrition.calories).toBe(234);
    expect(meal.aiNutrition).toBeNull();
  });

  it("does not recalculate for a plan that does not carry the feature", async () => {
    const reestimator = new StubReestimator([
      {
        per100g: {
          calories: 130,
          protein: 3,
          carbohydrates: 28,
          fat: 0.3,
          fiber: 0.4,
        },
        portionGrams: 200,
      },
    ]);
    const { service, repository } = createService({
      photoStore: new InMemoryPhotoStore(),
      reestimator,
      guard: new StubGuard(false),
    });
    const scan = await repository.createScan({
      id: "scan-1",
      userId: "user-1",
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 522,
        protein: 31.3,
        carbohydrates: 50.8,
        fat: 18.5,
        fiber: 0.7,
      },
      imageKey: "meals/user-1/scan-1.jpg",
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });

    const meal = await service.confirmScan("user-1", scan.id, [rice]);

    expect(meal.aiNutrition).toBeNull();
    expect(reestimator.calls).toBe(0);
  });

  it("does not reserve the daily quota of the photos again", async () => {
    // The photo was stored at scan time, and that storage consumed the unit
    // of the daily quota. The recalculation must not charge a second one.
    const guard = new StubGuard(true);
    const store = new InMemoryPhotoStore();
    const { service, repository } = createService({
      photoStore: store,
      reestimator: new StubReestimator([
        {
          per100g: {
            calories: 130,
            protein: 3,
            carbohydrates: 28,
            fat: 0.3,
            fiber: 0.4,
          },
          portionGrams: 200,
        },
      ]),
      guard,
    });
    await store.put({
      userId: "user-1",
      mealId: "scan-1",
      bytes: new Uint8Array([1, 2, 3]),
      mediaType: "image/jpeg",
    });
    const scan = await repository.createScan({
      id: "scan-1",
      userId: "user-1",
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 522,
        protein: 31.3,
        carbohydrates: 50.8,
        fat: 18.5,
        fiber: 0.7,
      },
      imageKey: "meals/user-1/scan-1.jpg",
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });

    const meal = await service.confirmScan("user-1", scan.id, [rice]);

    expect(meal.aiNutrition?.calories).toBe(260);
    expect(guard.reservations).toBe(0);
  });
});

/**
 * The photo store of the tests.
 */
class InMemoryPhotoStore implements MealPhotoStore {
  private readonly objects = new Map<
    string,
    { bytes: Uint8Array; mediaType: string }
  >();

  async put(input: {
    userId: string;
    mealId: string;
    bytes: Uint8Array;
    mediaType: string;
  }): Promise<string> {
    const key = `meals/${input.userId}/${input.mealId}.jpg`;
    this.objects.set(key, { bytes: input.bytes, mediaType: input.mediaType });
    return key;
  }

  async get(input: {
    userId: string;
    key: string;
  }): Promise<{ bytes: Uint8Array; mediaType: string } | null> {
    if (!input.key.startsWith(`meals/${input.userId}/`)) {
      return null;
    }
    return this.objects.get(input.key) ?? null;
  }
}

/**
 * The recalculator of the tests.
 */
class StubReestimator implements MealNutritionReestimator {
  calls = 0;

  constructor(private readonly estimates: ReestimatedFood[] | null) {}

  async reestimate(): Promise<ReestimatedFood[] | null> {
    this.calls += 1;
    return this.estimates;
  }
}

/**
 * The guard of the tests.
 */
class StubGuard {
  reservations = 0;

  constructor(private readonly enabled: boolean) {}

  async isEnabled(): Promise<boolean> {
    return this.enabled;
  }

  async reserve(): Promise<{
    commit: () => Promise<void>;
    release: () => Promise<void>;
  }> {
    this.reservations += 1;

    return {
      commit: async () => undefined,
      release: async () => undefined,
    };
  }
}