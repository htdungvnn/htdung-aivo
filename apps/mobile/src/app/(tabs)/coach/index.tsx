import { FocusFade } from "@/components/motion";
import { CoachChatScreen } from "@/features/coach/screens/coach-chat-screen";

/**
 * The Coach destination.
 *
 * The destination answers the question "what should I do and why?", so it
 * opens on the chat with the coach. The workout session lives under the Plan
 * destination, because a workout of the day is a plan and not a question.
 *
 * The destination fades in when its tab gains focus, as the other four do.
 */
export default function CoachScreen() {
  return (
    <FocusFade>
      <CoachChatScreen />
    </FocusFade>
  );
}
