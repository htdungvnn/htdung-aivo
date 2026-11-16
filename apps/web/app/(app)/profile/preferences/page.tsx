import type { Metadata } from "next";

import { PreferencesScreen } from "@/src/features/profile/preferences-screen";

export const metadata: Metadata = {
  title: "Profile — AIVO",
  description: "The preferences of your AIVO account.",
};

/**
 * The `preferences` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function PreferencesPage() {
  return <PreferencesScreen />;
}
