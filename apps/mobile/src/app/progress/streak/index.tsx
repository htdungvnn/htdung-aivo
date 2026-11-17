import { Redirect } from "expo-router";

/** The former address of the streak. */
export default function ProgressStreakRedirect() {
  return <Redirect href="/coach/streak" />;
}
