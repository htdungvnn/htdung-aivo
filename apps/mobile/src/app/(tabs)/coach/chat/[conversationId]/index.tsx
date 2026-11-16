import { CoachConversationScreen } from "@/features/coach/screens/coach-conversation-screen";

/**
 * One conversation with the coach.
 *
 * The route resolves the conversation the server owns: the identifier in the
 * path is never trusted, and a conversation of another user is not found.
 */
export default function CoachConversationRoute({
  params,
}: {
  params: Record<string, string | string[]>;
}) {
  const conversationId = params["conversationId"];
  const id = Array.isArray(conversationId)
    ? (conversationId[0] ?? "")
    : (conversationId ?? "");

  return <CoachConversationScreen conversationId={id} />;
}
