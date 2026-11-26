import { permanentRedirect } from "next/navigation";

/**
 * The preferences of the weekly report, on the Web.
 *
 * The preferences live in the Progress destination, so this address redirects
 * to them.
 */
export default function CoachReportPreferencesRoute() {
  permanentRedirect("/progress/reports/preferences");
}
