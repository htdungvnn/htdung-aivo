import { Stack } from "expo-router";

import { useStackScreenOptions } from "@/features/navigation/use-stack-screen-options";

/**
 * The stack of the nutrition of the plan.
 *
 * The nutrition lives under the Plan destination, so the screens of the
 * diary of the meals are pushed on top of the plan and the tab bar stays.
 */
export default function PlanNutritionLayout() {
  return (
    <Stack screenOptions={useStackScreenOptions()}>
      <Stack.Screen name="index" />
      <Stack.Screen name="today" />
      <Stack.Screen name="meals" />
      <Stack.Screen name="log" />
      <Stack.Screen name="history" />
      <Stack.Screen name="capture" />
      <Stack.Screen name="scan" />
      <Stack.Screen name="recommendations" />
      <Stack.Screen name="meal-plan" />
    </Stack>
  );
}
