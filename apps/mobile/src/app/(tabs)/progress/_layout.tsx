import { Stack } from "expo-router";

/**
 * The stack of the Progress destination.
 *
 * The analysis of the user is the first screen of the destination. The
 * goals, the streak, the achievements, the records and the reports are pushed
 * on top of it, so the tab bar stays while the user reads them.
 */
export default function ProgressLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="analysis" />
      <Stack.Screen name="achievements" />
      <Stack.Screen name="goals" />
      <Stack.Screen name="records" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="streak" />
    </Stack>
  );
}
