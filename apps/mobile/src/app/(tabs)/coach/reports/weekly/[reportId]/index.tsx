import { useLocalSearchParams } from "expo-router";

import { WeeklyReportScreen } from "@/features/weekly-report/screens/weekly-report-screen";

/**
 * The weekly report of a week.
 */
export default function CoachWeeklyReportRoute() {
  const { reportId } = useLocalSearchParams<{ reportId: string }>();

  if (typeof reportId !== "string" || reportId.length === 0) {
    return null;
  }

  return <WeeklyReportScreen reportId={reportId} />;
}
