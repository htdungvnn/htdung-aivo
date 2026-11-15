import { Redirect } from "expo-router";

/**
 * The meal plan of the nutrition.
 *
 * The meal plan is the sixth destination of the app, so it lives under
 * `/meals`. The old path stays as a redirect, so a deep link that a user
 * saved before the move still opens the plan.
 */
export default function NutritionMealPlanRoute() {
  return <Redirect href="/meals" />;
}
