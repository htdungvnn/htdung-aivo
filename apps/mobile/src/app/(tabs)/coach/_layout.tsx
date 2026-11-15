import { Stack } from "expo-router";

/**
 * The stack of the Coach destination.
 *
 * The native tab bar keeps a navigation stack per destination, but only for
 * the screens the destination declares. The stack of the Coach destination
 * holds the chat, the history of the conversations and the session of the
 * coach.
 */
export default function CoachLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="chat" />
      <Stack.Screen name="chat/[conversationId]" />
      <Stack.Screen name="history" />
    </Stack>
  );
}
