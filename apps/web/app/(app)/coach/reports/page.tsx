import { permanentRedirect } from "next/navigation";

/**
 * The history of the weekly reports, on the Web.
 *
 * The reports live in the Progress destination, so this address redirects to
 * them.
 */
export default function CoachReportsRoute() {
  permanentRedirect("/progress/reports/weekly");
}
