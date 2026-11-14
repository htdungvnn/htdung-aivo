import { Stack } from "expo-router";

/**
 * The stack of the Coach destination.
 *
 * The native tab bar keeps a navigation stack per destination, but only for
 * the screens the destination declares. The stack of the Coach destination
 * holds the coach home, the exercise picker, the session and the summary, so
 * a screen can be pushed on top of the coach home and the tab bar stays.
 */
export default function CoachLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="exercise" />
      <Stack.Screen name="session" />
      <Stack.Screen name="summary" />
    </Stack>
  );
}
