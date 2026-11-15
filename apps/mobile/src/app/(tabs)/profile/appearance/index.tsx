import { SettingsScreen } from "@/features/settings/settings-screen";

/**
 * The appearance of the app.
 *
 * The theme is chosen together with the other preferences, so the route
 * opens the settings screen.
 */
export default function AppearanceRoute() {
  return <SettingsScreen />;
}
