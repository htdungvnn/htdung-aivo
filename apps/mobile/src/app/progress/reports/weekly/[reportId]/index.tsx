import { Redirect, useLocalSearchParams } from "expo-router";

/**
 * The former address of a weekly report.
 *
 * The email of the weekly report links here, so the address keeps opening
 * the report after the Progress moved into the AI assistant.
 */
export default function ProgressWeeklyReportRedirect() {
  const { reportId } = useLocalSearchParams<{ reportId: string }>();

  if (typeof reportId !== "string" || reportId.length === 0) {
    return <Redirect href="/coach/reports" />;
  }

  return (
    <Redirect
      href={{ pathname: "/coach/reports/weekly/[reportId]", params: { reportId } }}
    />
  );
}
