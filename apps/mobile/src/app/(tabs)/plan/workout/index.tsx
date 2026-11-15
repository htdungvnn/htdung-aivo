import { CoachHomeScreen } from "@/features/coach/screens/coach-home-screen";

/**
 * The workout of the day.
 *
 * The screen answers the question "am I ready for the workout of the day?".
 * It lives under the Plan destination, because a workout of the day is a
 * plan and not a question for the coach.
 */
export default function WorkoutScreen() {
  return <CoachHomeScreen />;
}
