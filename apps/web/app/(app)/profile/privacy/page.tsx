import type { Metadata } from "next";

import { PrivacyScreen } from "@/src/features/profile/privacy-screen";

export const metadata: Metadata = {
  title: "Profile — AIVO",
  description: "The preferences of your AIVO account.",
};

/**
 * The `privacy` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function PrivacyPage() {
  return <PrivacyScreen />;
}
