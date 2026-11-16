import type { Metadata } from "next";

import { BodyScreen } from "@/src/features/body/body-screen";

export const metadata: Metadata = {
  title: "Weight — AIVO",
  description:
    "Record your weight so AIVO can follow your trend and update your plan.",
};

/**
 * The personal data route.
 *
 * The screen records the measurements of the body. The data is sensitive, so
 * the screen never leaves the signed-in area and never sends a measurement
 * anywhere but the AIVO API.
 */
export default function PersonalPage() {
  return <BodyScreen />;
}
