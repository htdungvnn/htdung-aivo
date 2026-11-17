import { Stack } from "expo-router";

import { useStackScreenOptions } from "@/features/navigation/use-stack-screen-options";

/**
 * The stack of the Meals destination.
 *
 * The destination owns the meal plan: the plan of the day, the plan of the
 * week and the diary of the meals that were eaten.
 */
export default function MealsLayout() {
  return (
    <Stack screenOptions={useStackScreenOptions()}>
      <Stack.Screen name="index" />
      <Stack.Screen name="plan" />
    </Stack>
  );
}
