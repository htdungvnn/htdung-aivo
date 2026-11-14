import type { OnboardingStateResponse } from "@aivo/types";

/**
 * The onboarding guard.
 *
 * The server owns the onboarding state, so the client only decides which area
 * of the app to show based on what the server answered. The rule lives in the
 * shared package, so the Web and the Mobile client always send a user to the
 * same place.
 */

/** The load state of the onboarding state. */
export type OnboardingStateLoadState = "loading" | "ready" | "error";

/** The input of the guard. */
export type OnboardingGuardInput = {
  /** The authentication state. */
  isAuthenticated: boolean;
  /** The server owned onboarding state, or `null` when it is not loaded yet. */
  state: OnboardingStateResponse | null;
  /** The load state of the onboarding state. */
  loadState: OnboardingStateLoadState;
};

/** The decision of the guard. */
export type OnboardingGuardResult = {
  /** Whether the signed-in area may be shown. */
  canShowApp: boolean;
  /** Whether the onboarding area must be shown. */
  needsOnboarding: boolean;
  /**
   * Whether the navigator may render.
   *
   * The app area stays closed until the server answered, so the user never
   * sees the signed-in area of a user who still has to onboard.
   */
  isResolved: boolean;
};

/**
 * Decide where the user belongs.
 *
 * A user who dismissed the onboarding keeps access to the app; the flow is
 * offered again later. The onboarding is only forced while the user has not
 * completed it and has not stepped away from it.
 */
export function resolveOnboardingGuard({
  isAuthenticated,
  state,
  loadState,
}: OnboardingGuardInput): OnboardingGuardResult {
  if (!isAuthenticated) {
    return { canShowApp: false, needsOnboarding: false, isResolved: true };
  }

  if (loadState === "loading") {
    return { canShowApp: false, needsOnboarding: false, isResolved: false };
  }

  // A failed lookup must not trap the user on a blank screen, so the app area
  // stays available and the onboarding is offered again.
  if (loadState === "error" || state === null) {
    return { canShowApp: true, needsOnboarding: false, isResolved: true };
  }

  const needsOnboarding = state.status !== "COMPLETED" && !state.dismissed;

  return { canShowApp: !needsOnboarding, needsOnboarding, isResolved: true };
}
