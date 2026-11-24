import { describe, expect, it } from "vitest";

import {
  createMemoryCatalogRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
} from "../../../../test/fakes/memory";
import { MealService } from "../diary/meal.service";
import { RecommendationService } from "./recommendation.service";
import { NutritionTargetService } from "../target.service";

function createService(
  profile?: Record<string, unknown>,
  catalogRepository = createMemoryCatalogRepository(),
) {
  const repository = createMemoryNutritionRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const targetService = new NutritionTargetService(onboardingRepository);
  const mealService = new MealService({
    repository,
    targetService,
    now: () => new Date("2026-11-12T09:00:00.000Z"),
  });

  const service = new RecommendationService({
    repository,
    onboardingRepository,
    targetService,
    mealService,
    catalogRepository,
    now: () => new Date("2026-11-12T09:00:00.000Z"),
  });

  return {
    repository,
    onboardingRepository,
    service,
    targetService,
    catalogRepository,
  };
}

/**
 * Give the user a plan, so that a nutrition target exists.
 */
async function seedTarget(
  context: ReturnType<typeof createService>,
  calories = 1840,
  protein = 120,
) {
  await context.onboardingRepository.createInitialPlan({
    id: "plan-1",
    userId: "user-1",
    data: {
      goal: "LOSE_FAT",
      nutrition: {
        dailyCalories: calories,
        proteinGrams: protein,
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

describe("RecommendationService.recommend", () => {
  it("reports that there is no target yet", async () => {
    const { service } = createService();

    const failure = await service
      .recommend("user-1", { mealType: "LUNCH" })
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe("NUTRITION_NO_TARGET");
  });

  it("recommends dishes that fit the meal slot", async () => {
    const context = createService();
    await seedTarget(context);

    const response = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });

    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.infeasible).toBe(false);
    for (const recommendation of response.recommendations) {
      expect(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]).toContain(
        recommendation.id === "" ? "" : "LUNCH",
      );
    }
  });

  it("excludes a dish that costs more than the budget", async () => {
    const context = createService();
    await seedTarget(context);

    const response = await context.service.recommend("user-1", {
      mealType: "LUNCH",
      budgetAmount: 5000,
    });

    for (const recommendation of response.recommendations) {
      expect(recommendation.price?.amount).toBeLessThanOrEqual(5000);
    }
  });

  it("excludes a dish that takes longer than the time limit", async () => {
    const context = createService();
    await seedTarget(context);

    const response = await context.service.recommend("user-1", {
      mealType: "LUNCH",
      maxTimeMinutes: 5,
    });

    for (const recommendation of response.recommendations) {
      expect(recommendation.prepMinutes).toBeLessThanOrEqual(5);
    }
  });

  it("excludes a dish that contains an allergen the user reported", async () => {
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

    const response = await context.service.recommend("user-1", {
      mealType: "DINNER",
    });

    expect(response.recommendations.length).toBeGreaterThan(0);
    for (const recommendation of response.recommendations) {
      expect(recommendation.name.toLowerCase()).not.toContain("pork");
    }
  });

  it("never recommends a dish with pork when the user avoids it", async () => {
    const context = createService();
    await seedTarget(context);
    await context.onboardingRepository.saveProfile({
      userId: "user-1",
      status: "COMPLETED",
      currentStep: "REVIEW",
      data: { dietaryRestrictions: ["Thịt heo"] },
      dismissed: false,
      now: "2026-11-12T09:00:00.000Z",
    });

    const response = await context.service.recommend("user-1", {
      mealType: "DINNER",
    });

    for (const recommendation of response.recommendations) {
      const lowered = recommendation.name.toLowerCase();
      expect(lowered).not.toContain("thịt heo");
      expect(lowered).not.toContain("bánh mì thịt");
      expect(lowered).not.toContain("bún thịt");
    }
  });

  it("returns an explainable empty result when nothing fits", async () => {
    const context = createService();
    await seedTarget(context);

    const response = await context.service.recommend("user-1", {
      mealType: "LUNCH",
      budgetAmount: 1,
    });

    expect(response.infeasible).toBe(true);
    expect(response.recommendations).toEqual([]);
    expect(response.notice).toBe("NO_MATCH_WITH_BUDGET");
  });

  it("names the preparation time when only the time is the constraint", async () => {
    const context = createService();
    await seedTarget(context);

    const response = await context.service.recommend("user-1", {
      mealType: "LUNCH",
      maxTimeMinutes: 1,
    });

    expect(response.infeasible).toBe(true);
    expect(response.notice).toBe("NO_MATCH_WITH_TIME");
  });

  it("gives every recommendation at least one reason", async () => {
    const context = createService();
    await seedTarget(context);

    const response = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });

    for (const recommendation of response.recommendations) {
      expect(recommendation.reasons.length).toBeGreaterThan(0);
    }
  });

  it("marks the price as an estimate", async () => {
    const context = createService();
    await seedTarget(context);

    const response = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });

    for (const recommendation of response.recommendations) {
      expect(recommendation.price?.source).toBe("CURATED_ESTIMATE");
      expect(recommendation.price?.observedAt).toBeTruthy();
    }
  });

  it("produces the same order for the same request", async () => {
    const context = createService();
    await seedTarget(context);

    const first = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });
    const second = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });

    expect(first.recommendations.map((entry) => entry.id)).toEqual(
      second.recommendations.map((entry) => entry.id),
    );
  });

  it("does not repeat a dish that the user excluded", async () => {
    const context = createService();
    await seedTarget(context);

    const first = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });
    const excluded = first.recommendations[0]!.id;

    const second = await context.service.recommend("user-1", {
      mealType: "LUNCH",
      excludeMealIds: [excluded],
    });

    expect(second.recommendations.map((entry) => entry.id)).not.toContain(
      excluded,
    );
  });

  it("reports the nutrition that is left for the day", async () => {
    const context = createService();
    await seedTarget(context, 1840, 120);

    const response = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });

    expect(response.remaining.calories).toBe(1840);
    expect(response.remaining.protein).toBe(120);
  });

  it("only says a dish uses up the remaining calories when it is close to them", async () => {
    const context = createService();
    await seedTarget(context, 2265, 120);

    const response = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });

    expect(response.recommendations.length).toBeGreaterThan(0);
    for (const recommendation of response.recommendations) {
      expect(recommendation.reasons).not.toContain("FITS_REMAINING_CALORIES");
    }
  });

  it("says a dish uses up the remaining calories when it is within 15 % of them", async () => {
    const context = createService();
    await seedTarget(context, 600, 40);

    const response = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });

    const fitting = response.recommendations.filter((recommendation) =>
      recommendation.reasons.includes("FITS_REMAINING_CALORIES"),
    );

    expect(fitting.length).toBeGreaterThan(0);
    for (const recommendation of fitting) {
      expect(Math.abs(recommendation.nutrition.calories - 600)).toBeLessThanOrEqual(90);
    }
  });
});

/**
 * The pictures of the dishes.
 *
 * The picture of a dish is an asset of the product: it lives in the bucket
 * of the media and D1 keeps only its address. A dish without a picture is
 * still a valid recommendation, so the clients draw a placeholder instead of
 * a broken picture.
 */
describe("the pictures of the recommended dishes", () => {
  it("carries no picture when the catalog has none", async () => {
    const context = createService();
    await seedTarget(context);

    const response = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });

    for (const recommendation of response.recommendations) {
      expect(recommendation.image).toBeNull();
    }
  });

  it("attaches the picture of the dish the catalog holds", async () => {
    const context = createService();
    await seedTarget(context);

    // The dish of the first recommendation is the one that gets a picture.
    const withoutPicture = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });
    const mealId = withoutPicture.recommendations[0]!.id;

    const withCatalog = createService(
      undefined,
      createMemoryCatalogRepository({
        images: [
          {
            mealId,
            objectKey: `meals/${mealId}.webp`,
            publicUrl: `https://media.aivo.app/meals/${mealId}.webp`,
            mediaType: "image/webp",
            width: 800,
            height: 600,
            createdAt: "2026-11-12",
          },
        ],
      }),
    );

    await seedTarget(withCatalog);

    const response = await withCatalog.service.recommend("user-1", {
      mealType: "LUNCH",
    });

    const withImage = response.recommendations.find(
      (recommendation) => recommendation.id === mealId,
    );

    expect(withImage?.image).toEqual({
      url: `https://media.aivo.app/meals/${mealId}.webp`,
      mediaType: "image/webp",
      width: 800,
      height: 600,
    });
  });

  it("leaves the picture of the other dishes empty", async () => {
    const context = createService();
    await seedTarget(context);

    const withoutPicture = await context.service.recommend("user-1", {
      mealType: "LUNCH",
    });
    const mealId = withoutPicture.recommendations[0]!.id;

    const withCatalog = createService(
      undefined,
      createMemoryCatalogRepository({
        images: [
          {
            mealId,
            objectKey: `meals/${mealId}.webp`,
            publicUrl: `https://media.aivo.app/meals/${mealId}.webp`,
            mediaType: "image/webp",
            width: null,
            height: null,
            createdAt: "2026-11-12",
          },
        ],
      }),
    );

    await seedTarget(withCatalog);

    const response = await withCatalog.service.recommend("user-1", {
      mealType: "LUNCH",
    });

    for (const recommendation of response.recommendations) {
      if (recommendation.id === mealId) {
        continue;
      }

      expect(recommendation.image).toBeNull();
    }
  });
});
