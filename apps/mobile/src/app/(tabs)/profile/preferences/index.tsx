import { PreferencesScreen } from "@/features/profile/screens/preferences-screen";

/**
 * The `preferences` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function PreferencesRoute() {
  return <PreferencesScreen />;
}
