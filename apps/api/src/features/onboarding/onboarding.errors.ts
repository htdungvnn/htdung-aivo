import type { OnboardingErrorCode } from "@aivo/types";

/**
 * A domain error that is safe to map onto a public API response.
 *
 * The `code` is part of the stable public contract; the message is written for
 * end users and must never contain internal details.
 */
export class OnboardingError extends Error {
  readonly code: OnboardingErrorCode;
  readonly status: number;

  constructor(code: OnboardingErrorCode, message: string, status = 400) {
    super(message);
    this.name = "OnboardingError";
    this.code = code;
    this.status = status;
  }
}

export const onboardingErrors = {
  invalidRequest: (message = "The onboarding answer is invalid.") =>
    new OnboardingError("INVALID_REQUEST", message, 400),
  incomplete: (
    message = "Some answers are still missing. Please review your plan.",
  ) => new OnboardingError("ONBOARDING_INCOMPLETE", message, 400),
  alreadyCompleted: (message = "Your onboarding is already complete.") =>
    new OnboardingError("ONBOARDING_ALREADY_COMPLETED", message, 409),
  planGenerationFailed: (
    message = "We couldn't finish your plan yet. Your answers have been saved.",
  ) => new OnboardingError("PLAN_GENERATION_FAILED", message, 500),
  internal: (message = "Something went wrong. Please try again.") =>
    new OnboardingError("ONBOARDING_INTERNAL_ERROR", message, 500),
} as const;
