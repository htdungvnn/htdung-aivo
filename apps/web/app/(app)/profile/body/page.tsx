import type { Metadata } from "next";

import { BodyInfoScreen } from "@/src/features/profile/body-info-screen";

export const metadata: Metadata = {
  title: "Profile — AIVO",
  description: "The body details behind your AIVO nutrition target.",
};

/**
 * The `body` route of the profile.
 *
 * The screen belongs to the signed-in area, so the data of the user never
 * leaves it.
 */
export default function BodyPage() {
  return <BodyInfoScreen />;
}
