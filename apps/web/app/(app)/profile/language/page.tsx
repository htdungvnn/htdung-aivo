import type { Metadata } from "next";

import { LanguageScreen } from "@/src/features/profile/language-screen";

export const metadata: Metadata = {
  title: "Profile — AIVO",
  description: "The preferences of your AIVO account.",
};

/**
 * The `language` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function LanguagePage() {
  return <LanguageScreen />;
}
