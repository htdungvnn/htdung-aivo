import { AppearanceScreen } from "@/features/profile/screens/appearance-screen";

/**
 * The `appearance` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function AppearanceRoute() {
  return <AppearanceScreen />;
}
