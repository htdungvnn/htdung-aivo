import { Redirect } from "expo-router";

/** The former history of the weekly reports. */
export default function ProgressReportsRedirect() {
  return <Redirect href="/coach/reports" />;
}
