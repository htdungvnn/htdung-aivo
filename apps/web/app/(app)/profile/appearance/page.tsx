import type { Metadata } from "next";

import { AppearanceScreen } from "@/src/features/profile/appearance-screen";

export const metadata: Metadata = {
  title: "Profile — AIVO",
  description: "The preferences of your AIVO account.",
};

/**
 * The `appearance` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function AppearancePage() {
  return <AppearanceScreen />;
}
