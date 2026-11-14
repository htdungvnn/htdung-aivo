import { WeeklyReportScreen } from "@/src/features/weekly-report/weekly-report-screen";

/**
 * The weekly report of a week.
 */
export default function WeeklyReportPage({
  params,
}: {
  params: { reportId: string };
}) {
  return <WeeklyReportScreen reportId={params.reportId} />;
}
