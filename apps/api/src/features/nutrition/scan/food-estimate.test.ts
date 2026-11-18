import { describe, expect, it } from "vitest";

import { createMemoryNutritionRepository } from "../../../../test/fakes/memory";
import type { NutritionRepository } from "../../../db/types";
import { FoodScanService } from "./food-scan.service";
import type {
  FoodNutritionEstimate,
  FoodNutritionEstimator,
} from "./food-estimate.provider";
import { isPlausibleEstimate } from "./food-estimate.provider";
import { hashImage } from "./image-hash";
import type { FoodVisionResult, NutritionVisionProvider } from "./food-vision.provider";

/**
 * The food scan reads the data it already has before it asks a model.
 *
 *   photo → vision names the foods → curated library → shared estimates in
 *   D1 → only the foods found nowhere go to the estimator → stored for every
 *   user.
 */

const rice = {
  name: "steamed rice",
  localName: "Cơm trắng",
  estimatedAmount: { value: 180, unit: "GRAM" as const },
  confidence: 0.9,
};
const banhCuon = {
  name: "zeta dish",
  localName: "Món zeta",
  estimatedAmount: { value: 200, unit: "GRAM" as const },
  confidence: 0.9,
};
const cheChuoi = {
  name: "omega soup",
  localName: "Món omega",
  estimatedAmount: { value: 1, unit: "BOWL" as const },
  confidence: 0.9,
};

function vision(foods: FoodVisionResult["foods"]): NutritionVisionProvider {
  return {
    lastModel: "stub-vision",
    analyzeFoodImage: async () => ({ foods, mealConfidence: 0.9 }),
  } as NutritionVisionProvider;
}

function estimator(answer: (names: string[]) => FoodNutritionEstimate[] | null) {
  const calls: string[][] = [];
  const provider: FoodNutritionEstimator = {
    estimate: async (foods) => {
      const names = foods.map((food) => food.localName ?? food.name);
      calls.push(names);
      return answer(names);
    },
  };
  return { provider, calls };
}

function estimateOf(name: string): FoodNutritionEstimate {
  return {
    name,
    per100g: { calories: 150, protein: 5, carbohydrates: 25, fat: 3, fiber: 1 },
    typicalServingGrams: 250,
  };
}

function service(
  repository: NutritionRepository,
  visionProvider: NutritionVisionProvider,
  foodEstimator: FoodNutritionEstimator | null,
) {
  return new FoodScanService({
    repository,
    provider: visionProvider,
    estimator: foodEstimator,
    confidenceThreshold: 0.75,
    now: () => new Date("2026-11-18T05:00:00.000Z"),
    hashImage,
  });
}

function scan(target: FoodScanService, userId: string, image: string) {
  return target.analyze({
    userId,
    imageBytes: new TextEncoder().encode(image),
    mediaType: "image/jpeg",
    mealType: "LUNCH",
  });
}

describe("the nutrition of a food the library does not know", () => {
  it("asks the estimator once, for the unknown foods only", async () => {
    const repository = createMemoryNutritionRepository();
    const { provider, calls } = estimator((names) => names.map(estimateOf));

    const result = await scan(
      service(repository, vision([rice, banhCuon, cheChuoi]), provider),
      "user-1",
      "photo-1",
    );

    expect(calls).toEqual([["Món zeta", "Món omega"]]);
    expect(result.candidates[0]).toMatchObject({ source: "AIVO_CURATED" });

    const estimated = result.candidates[1]!;
    expect(estimated.source).toBe("AI_ESTIMATED");
    expect(estimated.nutrition.calories).toBe(300);
    // An estimate always waits for the confirmation of the user.
    expect(estimated.confidence).toBe("NEEDS_REVIEW");

    // A bowl is converted with the typical serving of the estimate.
    expect(result.candidates[2]!.grams).toBe(250);
  });

  it("reuses the stored estimate for every user, without a model call", async () => {
    const repository = createMemoryNutritionRepository();
    const { provider, calls } = estimator((names) => names.map(estimateOf));

    await scan(service(repository, vision([banhCuon]), provider), "user-1", "photo-1");
    const second = await scan(
      service(repository, vision([banhCuon]), provider),
      "user-2",
      "photo-2",
    );

    expect(calls).toHaveLength(1);
    expect(second.candidates[0]!.nutrition.calories).toBe(300);
    expect(second.candidates[0]!.source).toBe("AI_ESTIMATED");
  });

  it("never calls the estimator when the library knows every food", async () => {
    const { provider, calls } = estimator((names) => names.map(estimateOf));

    await scan(
      service(createMemoryNutritionRepository(), vision([rice]), provider),
      "user-1",
      "photo-1",
    );

    expect(calls).toHaveLength(0);
  });

  it("keeps the scan when the estimator answers nothing", async () => {
    const repository = createMemoryNutritionRepository();
    const { provider } = estimator(() => null);

    const result = await scan(
      service(repository, vision([banhCuon]), provider),
      "user-1",
      "photo-1",
    );

    expect(result.candidates[0]!.nutrition.calories).toBe(0);
    expect(result.candidates[0]!.source).toBe("AI_ESTIMATED");
    expect(await repository.findFoodEstimates(["mon zeta"])).toEqual([]);
  });
});

describe("the plausibility of an estimate", () => {
  it("accepts an estimate whose energy matches its macronutrients", () => {
    expect(isPlausibleEstimate(estimateOf("x"))).toBe(true);
  });

  it.each([
    ["more than 900 kcal per 100 g", { calories: 1200, protein: 10, carbohydrates: 10, fat: 120, fiber: 0 }],
    ["macronutrients above 100 g", { calories: 400, protein: 60, carbohydrates: 60, fat: 5, fiber: 0 }],
    ["energy far from the macronutrients", { calories: 600, protein: 5, carbohydrates: 10, fat: 2, fiber: 0 }],
    ["a negative value", { calories: 100, protein: -1, carbohydrates: 20, fat: 2, fiber: 0 }],
  ])("rejects %s", (_label, per100g) => {
    expect(
      isPlausibleEstimate({ name: "x", per100g, typicalServingGrams: 200 }),
    ).toBe(false);
  });
});
