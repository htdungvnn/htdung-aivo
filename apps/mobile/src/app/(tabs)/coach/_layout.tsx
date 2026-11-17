import { Stack } from "expo-router";

import { peerScreenOptions } from "@/features/navigation/motion";
import { useStackScreenOptions } from "@/features/navigation/use-stack-screen-options";

/**
 * The stack of the AI assistant.
 *
 * The native tab bar keeps a navigation stack per destination, but only for
 * the screens the destination declares. The assistant has two views at its
 * root, the chat and the analysis, and the screens of the analysis (a
 * dimension, the weekly reports, the streak) are pushed on top of it.
 *
 * The analysis used to be the Progress tab. It moved here at the request of
 * the product owner, so the tab bar carries five destinations.
 */
export default function CoachLayout() {
  return (
    <Stack screenOptions={useStackScreenOptions()}>
      <Stack.Screen name="index" />
      <Stack.Screen name="chat" />
      <Stack.Screen name="chat/[conversationId]" />
      <Stack.Screen name="history" />
      {/* The analysis is a peer of the chat, so the switch fades, never slides. */}
      <Stack.Screen name="analysis/index" options={peerScreenOptions()} />
      <Stack.Screen name="analysis/[dimension]" />
      <Stack.Screen name="reports/index" />
      <Stack.Screen name="reports/preferences" />
      <Stack.Screen name="reports/weekly/[reportId]" />
      <Stack.Screen name="streak" />
    </Stack>
  );
}
