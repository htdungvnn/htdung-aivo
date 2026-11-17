import { Stack } from "expo-router";

import { useStackScreenOptions } from "@/features/navigation/use-stack-screen-options";

/**
 * The stack of the Profile destination.
 *
 * The settings of the user are the first screen of the destination. The
 * details of the account, the goals, the preferences and the privacy pages
 * are pushed on top of it, so the tab bar stays while the user changes a
 * setting.
 */
export default function ProfileLayout() {
  return (
    <Stack screenOptions={useStackScreenOptions()}>
      <Stack.Screen name="index" />
      <Stack.Screen name="appearance" />
      <Stack.Screen name="email" />
      <Stack.Screen name="goals" />
      <Stack.Screen name="integrations" />
      <Stack.Screen name="language" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="notifications/report" />
      <Stack.Screen name="personal" />
      <Stack.Screen name="preferences" />
      <Stack.Screen name="privacy" />
      <Stack.Screen name="subscription" />
      <Stack.Screen name="support" />
    </Stack>
  );
}
