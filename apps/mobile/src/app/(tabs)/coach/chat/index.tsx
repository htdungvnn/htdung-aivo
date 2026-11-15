import { CoachChatScreen } from "@/features/coach/screens/coach-chat-screen";

/**
 * The chat of the coach.
 *
 * The route is the chat of a new conversation. It sits one level below the
 * destination, so the user can come back to the destination with the back
 * affordance of the header.
 */
export default function CoachChatRoute() {
  return <CoachChatScreen />;
}
