import { SessionHistoryScreen } from "@/src/features/coach/session-history-screen";

/**
 * The history of the workout sessions.
 *
 * The route lives under the Coach destination, because a past session is a
 * question the user asks the coach about their own training.
 */
export default function CoachSessionHistoryPage() {
  return <SessionHistoryScreen />;
}
