import type {
  AuthIdentitiesResponse,
  ProfileBodyInput,
  ProfileBodyResponse,
  ProfilePreferencesResponse,
} from "@aivo/types";

import { API_BASE_URL, toApiError } from "@/src/lib/api";

/**
 * The profile client for the AIVO API.
 *
 * The web app is a UI only: it never decides which goal a user has, never
 * converts a weight and never resolves a sign-in method. The server owns
 * every one of those answers.
 */

/**
 * Read the preferences of the profile.
 *
 * The preferences are the goal, the target weight and the unit system of the
 * user.
 */
export async function getProfilePreferences(): Promise<ProfilePreferencesResponse> {
  const response = await fetch(`${API_BASE_URL}/profile/preferences`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toApiError(response, "PROFILE_INTERNAL_ERROR" as never);
  }

  return (await response.json()) as ProfilePreferencesResponse;
}

/**
 * Store the preferences of the profile.
 *
 * Only the fields the caller sends are changed, so a screen that saves the
 * units never erases the goal.
 */
export async function saveProfilePreferences(
  preferences: ProfilePreferencesResponse extends never
    ? never
    : Partial<{
        primaryGoal: ProfilePreferencesResponse["primaryGoal"];
        targetWeightKg: number;
        units: ProfilePreferencesResponse["units"];
      }>,
): Promise<ProfilePreferencesResponse> {
  const response = await fetch(`${API_BASE_URL}/profile/preferences`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    credentials: "include",
    body: JSON.stringify(preferences),
  });

  if (!response.ok) {
    throw await toApiError(response, "PROFILE_INTERNAL_ERROR" as never);
  }

  return (await response.json()) as ProfilePreferencesResponse;
}

/**
 * Read the body details of the profile and the target they produce.
 */
export async function getProfileBody(): Promise<ProfileBodyResponse> {
  const response = await fetch(`${API_BASE_URL}/profile/body`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toApiError(response, "PROFILE_INTERNAL_ERROR" as never);
  }

  return (await response.json()) as ProfileBodyResponse;
}

/**
 * Store the body details. The four values are always sent in cm and kg.
 */
export async function saveProfileBody(
  input: ProfileBodyInput,
): Promise<ProfileBodyResponse> {
  const response = await fetch(`${API_BASE_URL}/profile/body`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    credentials: "include",
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await toApiError(response, "PROFILE_INTERNAL_ERROR" as never);
  }

  return (await response.json()) as ProfileBodyResponse;
}

/**
 * Read the sign-in methods linked to the account.
 *
 * The identifier of a provider never leaves the server: the clients only
 * need to know which methods are linked.
 */
export async function getAuthIdentities(): Promise<AuthIdentitiesResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/identities`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toApiError(response, "AUTH_INTERNAL_ERROR");
  }

  return (await response.json()) as AuthIdentitiesResponse;
}
