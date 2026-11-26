import { permanentRedirect } from "next/navigation";

/**
 * One weekly report, on the Web.
 *
 * The reports live in the Progress destination, so this address redirects to
 * the same report there.
 */
export default function CoachWeeklyReportRoute({
  params,
}: {
  params: { reportId: string };
}) {
  permanentRedirect(
    `/progress/reports/weekly/${encodeURIComponent(params.reportId)}`,
  );
}
