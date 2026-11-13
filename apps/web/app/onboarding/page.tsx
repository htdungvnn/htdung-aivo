import type { Metadata } from "next";

import { OnboardingFlow } from "@/src/features/onboarding/onboarding-flow";

export const metadata: Metadata = {
  title: "Set up your plan — AIVO",
  description:
    "Tell AIVO about your goals, lifestyle and preferences so it can build your plan.",
};

/**
 * The onboarding route.
 *
 * The screen is a client component because the flow is driven by the server
 * state of the signed-in user.
 */
export default function OnboardingPage() {
  return <OnboardingFlow />;
}
