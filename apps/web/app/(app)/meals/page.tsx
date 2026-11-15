import { MealPlanScreen } from "@/src/features/nutrition/meal-plan-screen";

/**
 * The Meals destination.
 *
 * The destination answers the question "what should I eat today?". It opens
 * on the meal plan, because the plan is the answer and the diary of the day
 * is one tap below it.
 */
export default function MealsPage() {
  return <MealPlanScreen />;
}
