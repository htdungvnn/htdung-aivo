import { redirect } from "next/navigation";

/**
 * The meal plan of the nutrition.
 *
 * The meal plan is the sixth destination of the app, so it lives under
 * `/meals`. The old path stays as a redirect, so a link that was saved
 * before the move still opens the plan.
 */
export default function NutritionMealPlanPage() {
  redirect("/meals");
}
