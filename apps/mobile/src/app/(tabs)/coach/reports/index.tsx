import { useRouter } from "expo-router";

import { WeeklyReportListScreen } from "@/features/weekly-report/screens/weekly-report-list-screen";

/**
 * The history of the weekly reports, inside the analysis of the assistant.
 */
export default function CoachReportsRoute() {
  const router = useRouter();

  return (
    <WeeklyReportListScreen
      onOpen={(report) =>
        router.push({
          pathname: "/coach/reports/weekly/[reportId]",
          params: { reportId: report.id },
        })
      }
    />
  );
}
