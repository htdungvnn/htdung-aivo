import type { Metadata } from "next";

import { OnboardingFlow } from "@/src/features/onboarding/onboarding-flow";

export const metadata: Metadata = {
  title: "Thiết lập kế hoạch — AIVO",
  description:
    "Cho AIVO biết mục tiêu, lối sống và sở thích của bạn để xây dựng kế hoạch riêng.",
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
