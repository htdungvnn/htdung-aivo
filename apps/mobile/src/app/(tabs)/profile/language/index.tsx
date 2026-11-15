import { SettingsScreen } from "@/features/settings/settings-screen";

/**
 * The language of the app.
 *
 * The language is chosen together with the other preferences, so the route
 * opens the settings screen.
 */
export default function LanguageRoute() {
  return <SettingsScreen />;
}
