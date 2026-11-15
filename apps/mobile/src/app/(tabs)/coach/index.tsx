import { CoachChatScreen } from "@/features/coach/screens/coach-chat-screen";

/**
 * The Coach destination.
 *
 * The destination answers the question "what should I do and why?", so it
 * opens on the chat with the coach. The workout session lives under the Plan
 * destination, because a workout of the day is a plan and not a question.
 */
export default function CoachScreen() {
  return <CoachChatScreen />;
}
