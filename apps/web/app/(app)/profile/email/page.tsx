import type { Metadata } from "next";

import { EmailScreen } from "@/src/features/profile/email-screen";

export const metadata: Metadata = {
  title: "Profile — AIVO",
  description: "The preferences of your AIVO account.",
};

/**
 * The `email` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function EmailPage() {
  return <EmailScreen />;
}
