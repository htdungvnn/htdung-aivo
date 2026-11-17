import { Redirect } from "expo-router";

/**
 * The former address of the workout history.
 *
 * The history moved to the Plan, next to the workout home and the sessions
 * it lists. The address keeps working for a link that still points here.
 */
export default function CoachSessionHistoryRoute() {
  return <Redirect href="/plan/workout/history" />;
}
