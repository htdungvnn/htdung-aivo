import { Stack } from "expo-router";

import { useStackScreenOptions } from "@/features/navigation/use-stack-screen-options";

/**
 * The stack of the Home destination.
 *
 * The dashboard is the first screen of the destination. The streak and the
 * missions are pushed on top of it, so the tab bar stays while the user
 * reads them.
 */
export default function HomeLayout() {
  return (
    <Stack screenOptions={useStackScreenOptions()}>
      <Stack.Screen name="index" />
      <Stack.Screen name="missions" />
      <Stack.Screen name="streak" />
    </Stack>
  );
}
