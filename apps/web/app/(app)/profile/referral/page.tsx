import type { Metadata } from "next";

import { ReferralScreen } from "@/src/features/billing/referral-screen";

export const metadata: Metadata = {
  title: "Profile — AIVO",
  description: "The invite program of your AIVO account.",
};

/**
 * The `referral` route of the profile.
 *
 * The screen belongs to the signed-in area, so the invite code of the user
 * never leaves it.
 */
export default function ReferralPage() {
  return <ReferralScreen />;
}
