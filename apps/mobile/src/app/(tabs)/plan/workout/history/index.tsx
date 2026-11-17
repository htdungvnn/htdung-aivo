import { SessionHistoryScreen } from "@/features/coach/screens/session-history-screen";

/**
 * The history of the workout sessions, inside the Plan destination.
 *
 * The workout home, the session and its detail live in the Plan, so the
 * history lives there too: opening it never switches the tab, and the back
 * button returns to the workout home.
 */
export default function PlanWorkoutHistoryRoute() {
  return <SessionHistoryScreen eyebrowKey="navigation.plan" />;
}
