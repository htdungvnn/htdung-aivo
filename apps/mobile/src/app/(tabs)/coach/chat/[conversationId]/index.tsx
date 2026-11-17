import { useLocalSearchParams } from "expo-router";

import { CoachConversationScreen } from "@/features/coach/screens/coach-conversation-screen";

/**
 * One conversation with the coach.
 *
 * The route resolves the conversation the server owns: the identifier in the
 * path is never trusted, and a conversation of another user is not found.
 */
export default function CoachConversationRoute() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();

  return (
    <CoachConversationScreen
      conversationId={typeof conversationId === "string" ? conversationId : ""}
    />
  );
}
