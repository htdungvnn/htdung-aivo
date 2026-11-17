import { Redirect } from "expo-router";

/** The former preferences of the weekly report. */
export default function ProgressReportPreferencesRedirect() {
  return <Redirect href="/coach/reports/preferences" />;
}
