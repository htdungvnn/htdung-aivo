import { BodyInfoScreen } from "@/features/profile/screens/body-info-screen";

/**
 * The `body` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function BodyInfoRoute() {
  return <BodyInfoScreen />;
}
