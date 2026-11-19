import type {
  AuthIdentitiesResponse,
  ProfileBodyResponse,
  ProfilePhysiologicalProfile,
  ProfilePreferencesResponse,
} from "@aivo/types";

import { API_BASE_URL } from "@/features/auth/constants";

/**
 * The profile client for the AIVO API.
 *
 * The mobile app is a UI only: it never decides which goal a user has, never
 * converts a weight and never resolves a sign-in method. The server owns
 * every one of those answers.
 */

/**
 * The error thrown when the API returns a non-2xx response.
 */
export class ProfileApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ProfileApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 */
async function toProfileApiError(response: Response): Promise<ProfileApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;

    if (typeof code === "string" && typeof message === "string") {
      return new ProfileApiError(code, message);
    }
  } catch {
    // Fall through to the generic error below.
  }

  return new ProfileApiError(
    "PROFILE_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

/**
 * The preferences the client can change.
 *
 * Every field is optional: a client only sends what the user changed, so a
 * client that never touches the units never erases the goal.
 */
export type ProfilePreferencesInput = {
  primaryGoal?: ProfilePreferencesResponse["primaryGoal"];
  targetWeightKg?: number;
  units?: ProfilePreferencesResponse["units"];
};

/**
 * Read the preferences of the profile.
 */
export async function getProfilePreferences(
  token: string,
): Promise<ProfilePreferencesResponse> {
  const response = await fetch(`${API_BASE_URL}/profile/preferences`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toProfileApiError(response);
  }

  return (await response.json()) as ProfilePreferencesResponse;
}

/**
 * Store the preferences of the profile.
 */
export async function saveProfilePreferences(
  token: string,
  preferences: ProfilePreferencesInput,
): Promise<ProfilePreferencesResponse> {
  const response = await fetch(`${API_BASE_URL}/profile/preferences`, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(preferences),
  });

  if (!response.ok) {
    throw await toProfileApiError(response);
  }

  return (await response.json()) as ProfilePreferencesResponse;
}

/**
 * Read the sign-in methods linked to the account.
 *
 * The identifier of a provider never leaves the server: the clients only
 * need to know which methods are linked.
 */
export async function getAuthIdentities(
  token: string,
): Promise<AuthIdentitiesResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/identities`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toProfileApiError(response);
  }

  return (await response.json()) as AuthIdentitiesResponse;
}

/**
 * The body details the client can save.
 *
 * All four are required and always in centimeters and kilograms: the screen
 * converts from the unit of the user before it calls the API.
 */
export type ProfileBodyInput = {
  age: number;
  physiologicalProfile: ProfilePhysiologicalProfile;
  heightCm: number;
  weightKg: number;
};

/**
 * Read the body details and the current nutrition target.
 */
export async function getProfileBody(
  token: string,
): Promise<ProfileBodyResponse> {
  const response = await fetch(`${API_BASE_URL}/profile/body`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toProfileApiError(response);
  }

  return (await response.json()) as ProfileBodyResponse;
}

/**
 * Store the body details. The server recalculates the nutrition target.
 */
export async function saveProfileBody(
  token: string,
  input: ProfileBodyInput,
): Promise<ProfileBodyResponse> {
  const response = await fetch(`${API_BASE_URL}/profile/body`, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await toProfileApiError(response);
  }

  return (await response.json()) as ProfileBodyResponse;
}
