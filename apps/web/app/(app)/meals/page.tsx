import { MealsScreen } from "@/src/features/nutrition/meals-screen";

/**
 * The Meals destination.
 *
 * The destination answers the question "what should I eat today?". It opens
 * on the AI menu, because the menu is the answer, and the plan the user
 * already built is one tap below it.
 */
export default function MealsPage() {
  return <MealsScreen />;
}
