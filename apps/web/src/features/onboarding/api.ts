import type {
  OnboardingCompleteResponse,
  OnboardingProfile,
  OnboardingStateResponse,
  OnboardingStep,
} from "@aivo/types";

import { API_BASE_URL, ApiError, toApiError } from "@/src/lib/api";

/**
 * The onboarding client for the AIVO API.
 *
 * The web app is a UI only: it never decides whether the onboarding is
 * complete, it only reads and writes the state the server owns.
 */

/**
 * Read the onboarding state of the signed-in user.
 */
export async function getOnboardingState(): Promise<OnboardingStateResponse> {
  const response = await fetch(`${API_BASE_URL}/onboarding`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toApiError(response);
  }

  return (await response.json()) as OnboardingStateResponse;
}

/**
 * Save a draft of the onboarding answers.
 */
export async function saveOnboardingDraft(
  profile: OnboardingProfile,
  currentStep?: OnboardingStep,
): Promise<OnboardingStateResponse> {
  const response = await fetch(`${API_BASE_URL}/onboarding`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ profile, currentStep }),
  });

  if (!response.ok) {
    throw await toApiError(response);
  }

  return (await response.json()) as OnboardingStateResponse;
}

/**
 * Let the user continue the onboarding later.
 *
 * The answers stay saved on the server, so the flow can be resumed at any
 * time.
 */
export async function dismissOnboarding(): Promise<OnboardingStateResponse> {
  const response = await fetch(`${API_BASE_URL}/onboarding/dismiss`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw await toApiError(response);
  }

  return (await response.json()) as OnboardingStateResponse;
}

/**
 * Complete the onboarding and generate the initial plan.
 */
export async function completeOnboarding(): Promise<OnboardingCompleteResponse> {
  const response = await fetch(`${API_BASE_URL}/onboarding/complete`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw await toApiError(response);
  }

  return (await response.json()) as OnboardingCompleteResponse;
}

export { ApiError };
