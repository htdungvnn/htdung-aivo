import type { NutritionTarget } from "@aivo/types";

import type { HealthRepository, OnboardingRepository } from "../../db/types";

/**
 * The nutrition targets of a day.
 *
 * The targets are owned by the plan generation, not by the nutrition feature.
 * The nutrition feature only reads them; it never calculates and never
 * overrides them. When a user has no plan yet, there is no target, and the
 * feature says so instead of guessing one.
 *
 * The target that is in force is the one of the **latest snapshot**, because
 * the snapshot is the conclusion of the engine at the moment of the last
 * event. The plan is the **baseline**: it is what the onboarding wrote, and it
 * is the fallback of a user who never logged a meal and never trained.
 */
export class NutritionTargetService {
  private readonly repository: OnboardingRepository;
  private readonly healthRepository: HealthRepository | null;

  constructor(
    repository: OnboardingRepository,
    healthRepository?: HealthRepository | null,
  ) {
    this.repository = repository;
    this.healthRepository = healthRepository ?? null;
  }

  /**
   * The nutrition target of a user.
   *
   * @returns The target, or `null` when the user has no plan with nutrition
   * targets yet.
   */
  async getTarget(
    userId: string,
    effectiveDate: string,
  ): Promise<NutritionTarget | null> {
    const snapshot = await this.healthRepository?.findLatestSnapshot(userId);

    const target = snapshot?.nutritionTarget ?? null;

    if (target) {
      return {
        calories: target.calories,
        proteinGrams: target.proteinGrams,
        carbohydrateGrams: target.carbohydrateGrams,
        fatGrams: target.fatGrams,
        fiberGrams: 0,
        effectiveDate,
      };
    }

    const plan = await this.repository.findInitialPlan(userId);
    const nutrition = plan?.data.nutrition;
    if (!nutrition) {
      return null;
    }

    return {
      calories: nutrition.dailyCalories,
      proteinGrams: nutrition.proteinGrams,
      carbohydrateGrams: nutrition.carbohydrateGrams,
      fatGrams: nutrition.fatGrams,
      fiberGrams: 0,
      effectiveDate,
    };
  }
}
