import { NutritionMealPlanScreen } from "@/features/nutrition/screens/nutrition-meal-plan-screen";

/**
 * The meal plan, inside the Meals destination.
 *
 * The Meals tab links to the plan. The plan used to open in the Plan tab, so
 * the tab bar switched under the user and the back button led to the Plan
 * instead of the menu they came from.
 */
export default function MealsPlanRoute() {
  return <NutritionMealPlanScreen />;
}
