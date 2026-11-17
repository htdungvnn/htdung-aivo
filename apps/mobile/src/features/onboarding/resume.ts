import type { OnboardingStateResponse } from "@aivo/types";

/**
 * True when the user can go back into the onboarding.
 *
 * The onboarding area used to be open only while the onboarding was needed,
 * and a dismissed onboarding is not needed: the app is offered at once. The
 * area therefore redirected a dismissed user to the Home, and nothing in the
 * app could reopen the questions.
 *
 * The area stays open until the onboarding is completed. The server owns the
 * state, so an unknown state never opens it.
 */
export function canResumeOnboarding(
  state: Pick<OnboardingStateResponse, "status"> | null,
): boolean {
  return state !== null && state.status !== "COMPLETED";
}
