import { permanentRedirect } from "next/navigation";

/**
 * The old path of the meal plan.
 *
 * The nutrition moved under the Plan destination when the navigation of the
 * app was built. The old path answers with a permanent redirect.
 */
export default function LegacyNutritionMealPlanRoute() {
  permanentRedirect("/plan/nutrition/meal-plan");
}