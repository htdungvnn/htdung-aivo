import { Stack } from "expo-router";

/**
 * The stack of the Plan destination.
 *
 * The plan of the day is the first screen of the destination. The nutrition
 * screens, the calendar, the missions and the workouts are pushed on top of
 * it, so the tab bar stays while the user works through them.
 */
export default function PlanLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="calendar" />
      <Stack.Screen name="missions" />
      <Stack.Screen name="today" />
      <Stack.Screen name="week" />
      <Stack.Screen name="workout" />
      <Stack.Screen name="nutrition" />
    </Stack>
  );
}
