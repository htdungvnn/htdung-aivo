import { NutritionMealPlanScreen } from "@/features/nutrition/screens/nutrition-meal-plan-screen";

/**
 * The meal plan of the nutrition.
 *
 * The AI menu of the Meals destination answers "what should I eat?". This
 * route answers the other half of the question: the plan the user already
 * built, the meals of the day and the meals the user swapped or completed.
 *
 * The route keeps its old path, so a deep link that a user saved before the
 * move of the plan still opens the plan.
 */
export default function NutritionMealPlanRoute() {
  return <NutritionMealPlanScreen />;
}
