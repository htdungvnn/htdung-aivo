import type { Metadata } from "next";

import { IntegrationsScreen } from "@/src/features/profile/integrations-screen";

export const metadata: Metadata = {
  title: "Profile — AIVO",
  description: "The preferences of your AIVO account.",
};

/**
 * The `integrations` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function IntegrationsPage() {
  return <IntegrationsScreen />;
}
