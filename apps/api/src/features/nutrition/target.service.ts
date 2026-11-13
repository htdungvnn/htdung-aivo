import type { NutritionTarget } from "@aivo/types";

import type { OnboardingRepository } from "../../db/types";

/**
 * The nutrition targets of a day.
 *
 * The targets are owned by the plan generation, not by the nutrition feature.
 * The nutrition feature only reads them; it never calculates and never
 * overrides them. When a user has no plan yet, there is no target, and the
 * feature says so instead of guessing one.
 */
export class NutritionTargetService {
  constructor(private readonly repository: OnboardingRepository) {}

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
