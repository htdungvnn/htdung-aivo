import { Stack } from "expo-router";

import { useStackScreenOptions } from "@/features/navigation/use-stack-screen-options";

/**
 * The stack of the Plan destination.
 *
 * The native tab bar keeps a navigation stack per destination, but only for
 * the screens the destination declares. The stack of the Plan destination
 * holds the plan of the day, the plan of the week, the workout of the day and
 * the missions, so a screen can be pushed on top of the plan and the tab bar
 * stays.
 */
export default function PlanLayout() {
  return (
    <Stack screenOptions={useStackScreenOptions()}>
      <Stack.Screen name="index" />
      <Stack.Screen name="today" />
      <Stack.Screen name="week" />
      <Stack.Screen name="calendar" />
      <Stack.Screen name="schedule/preferences" />
      <Stack.Screen name="missions" />
      <Stack.Screen name="workout" />
      <Stack.Screen name="workout/exercise" />
      <Stack.Screen name="workout/exercise/guide" />
      <Stack.Screen name="workout/session" />
      <Stack.Screen name="workout/summary" />
      <Stack.Screen name="workout/[workoutId]" />
      <Stack.Screen name="workout/[workoutId]/start" />
      <Stack.Screen name="workout/session/[sessionId]" />
      <Stack.Screen name="workout/history" />
      <Stack.Screen name="nutrition" />
    </Stack>
  );
}
