import { PrivacyScreen } from "@/features/profile/screens/privacy-screen";

/**
 * The `privacy` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function PrivacyRoute() {
  return <PrivacyScreen />;
}
