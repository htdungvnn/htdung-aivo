import { Redirect } from "expo-router";

/**
 * The former workout home.
 *
 * The workout is now the "Tập luyện" tab of the Plan page, next to the plan
 * of the day. The address keeps working for a link that still points here.
 */
export default function PlanWorkoutRedirect() {
  return <Redirect href={{ pathname: "/plan", params: { view: "workout" } }} />;
}
