import { CoachWorkspace } from "@/src/features/coach/coach-workspace";
import { CoachHistoryScreen } from "@/src/features/coach/coach-history-screen";

/**
 * The log of the sessions.
 *
 * The route lives under the Coach destination, because a past session is a
 * question the user asks the coach about their own training.
 */
export default function CoachSessionHistoryPage() {
  return (
    <CoachWorkspace>
      <CoachHistoryScreen />
    </CoachWorkspace>
  );
}
