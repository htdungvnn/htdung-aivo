/**
 * The onboarding guard of the mobile app.
 *
 * The rule itself lives in the shared package, so the Web and the Mobile
 * client send a user to the same place. The re-export keeps the import path
 * of the app stable.
 */
export {
  resolveOnboardingGuard,
  type OnboardingGuardInput,
  type OnboardingGuardResult,
  type OnboardingStateLoadState,
} from "@aivo/onboarding-content";
