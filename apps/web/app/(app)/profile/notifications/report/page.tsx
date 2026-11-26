import { permanentRedirect } from "next/navigation";

/**
 * The preferences of the weekly report, inside the Profile destination.
 *
 * The Mobile app opens the preferences of the report inside the settings, so
 * they live at `/profile/notifications/report` there. The Web app keeps them
 * in the Progress destination, so this address redirects to them.
 *
 * The redirect is permanent, so a link of the Mobile app keeps working in
 * the browser.
 */
export default function ProfileReportPreferencesRoute() {
  permanentRedirect("/progress/reports/preferences");
}
