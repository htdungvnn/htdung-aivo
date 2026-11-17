import { WeeklyReportPreferencesScreen } from "@/features/weekly-report/screens/weekly-report-preferences-screen";

/**
 * The weekly report preferences, inside the Profile destination.
 *
 * The preferences and the notifications of the profile link to them. They
 * used to open in the Progress tab, so the back button left the user on the
 * Progress overview instead of the settings they came from.
 */
export default function ProfileReportPreferencesRoute() {
  return <WeeklyReportPreferencesScreen eyebrowKey="navigation.profile" />;
}
