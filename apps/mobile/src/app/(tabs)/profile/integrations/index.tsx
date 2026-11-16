import { IntegrationsScreen } from "@/features/profile/screens/integrations-screen";

/**
 * The `integrations` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function IntegrationsRoute() {
  return <IntegrationsScreen />;
}
