import { CoachWorkspace } from "@/src/features/coach/coach-workspace";
import { CoachHistoryScreen } from "@/src/features/coach/coach-history-screen";

/**
 * The history of the workout sessions, inside the Plan destination.
 *
 * The session, its detail and its history belong to the same question, so
 * the history lives next to the workout of the day. The route is not a
 * placeholder: the screen already exists.
 */
export default function PlanWorkoutHistoryPage() {
  return (
    <CoachWorkspace>
      <CoachHistoryScreen />
    </CoachWorkspace>
  );
}
