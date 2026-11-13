import type {
  OnboardingCompleteResponse,
  OnboardingProfile,
  OnboardingStateResponse,
  OnboardingStep,
} from "@aivo/types";

import { API_BASE_URL } from "../auth/constants";

/**
 * The onboarding client for the AIVO API.
 *
 * The mobile app is a UI only: it never decides whether the onboarding is
 * complete, it only reads and writes the state the server owns.
 */

/** The error thrown when the API returns a non-2xx response. */
export class OnboardingApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "OnboardingApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 */
async function toOnboardingApiError(
  response: Response,
): Promise<OnboardingApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;
    if (typeof code === "string" && typeof message === "string") {
      return new OnboardingApiError(code, message);
    }
  } catch {
    // Fall through to the generic error below.
  }
  return new OnboardingApiError(
    "ONBOARDING_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

/**
 * Read the onboarding state of the signed-in user.
 */
export async function getOnboardingState(
  token: string,
): Promise<OnboardingStateResponse> {
  const response = await fetch(`${API_BASE_URL}/onboarding`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toOnboardingApiError(response);
  }

  return (await response.json()) as OnboardingStateResponse;
}

/**
 * Save a draft of the onboarding answers.
 */
export async function saveOnboardingDraft(
  token: string,
  profile: OnboardingProfile,
  currentStep?: OnboardingStep,
): Promise<OnboardingStateResponse> {
  const response = await fetch(`${API_BASE_URL}/onboarding`, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ profile, currentStep }),
  });

  if (!response.ok) {
    throw await toOnboardingApiError(response);
  }

  return (await response.json()) as OnboardingStateResponse;
}

/**
 * Let the user continue the onboarding later.
 */
export async function dismissOnboarding(
  token: string,
): Promise<OnboardingStateResponse> {
  const response = await fetch(`${API_BASE_URL}/onboarding/dismiss`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toOnboardingApiError(response);
  }

  return (await response.json()) as OnboardingStateResponse;
}

/**
 * Complete the onboarding and generate the initial plan.
 */
export async function completeOnboarding(
  token: string,
): Promise<OnboardingCompleteResponse> {
  const response = await fetch(`${API_BASE_URL}/onboarding/complete`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toOnboardingApiError(response);
  }

  return (await response.json()) as OnboardingCompleteResponse;
}
