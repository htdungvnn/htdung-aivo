import { useRouter } from "expo-router";

import { WeeklyReportListScreen } from "@/features/weekly-report/screens/weekly-report-list-screen";

/**
 * The history of the weekly reports.
 */
export default function WeeklyReportsRoute() {
  const router = useRouter();

  return (
    <WeeklyReportListScreen
      onOpen={(report) =>
        router.push(`/progress/reports/weekly/${report.id}`)
      }
    />
  );
}
