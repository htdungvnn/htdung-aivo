import type { AuthErrorCode, AuthUser } from "@aivo/types";

import { normalizeBaseUrl } from "@/src/lib/api";

/**
 * The public API base URL.
 *
 * The web app never talks to the authentication database directly; it only
 * calls the Auth Service.
 */
export const API_BASE_URL = normalizeBaseUrl(
  process.env["NEXT_PUBLIC_AIVO_API_URL"] ?? "http://localhost:8787",
);

/** The error thrown when the API returns a non-2xx response. */
export class AuthApiError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = "AuthApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 *
 * Unknown failures are reported as `AUTH_INTERNAL_ERROR` so that the client
 * never depends on the server's internal error format.
 */
export async function toAuthApiError(
  response: Response,
): Promise<AuthApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;
    if (typeof code === "string" && typeof message === "string") {
      return new AuthApiError(code as AuthErrorCode, message);
    }
  } catch {
    // Fall through to the generic error below.
  }
  return new AuthApiError(
    "AUTH_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

export type SessionResponse = {
  user: AuthUser;
  session: { id: string; expiresAt: string };
};

export type VerifyOtpResponse = {
  user: AuthUser;
  isNewUser: boolean;
  session: { id: string; expiresAt: string };
};

/**
 * Request an OTP code.
 *
 * The response is always generic, so the caller cannot tell whether the
 * account exists.
 */
export async function requestOtp(email: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/email/otp/request`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    throw await toAuthApiError(response);
  }
}

/**
 * Verify an OTP code. The session is stored in an HttpOnly cookie.
 */
export async function verifyOtp(
  email: string,
  code: string,
): Promise<VerifyOtpResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/email/otp/verify`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, code }),
  });

  if (!response.ok) {
    throw await toAuthApiError(response);
  }

  return (await response.json()) as VerifyOtpResponse;
}

/**
 * Read the current session.
 */
export async function getSession(): Promise<SessionResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/session`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toAuthApiError(response);
  }

  return (await response.json()) as SessionResponse;
}

/**
 * Revoke the current session.
 */
export async function logout(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok && response.status !== 204) {
    throw await toAuthApiError(response);
  }
}

/**
 * Build the URL that starts a provider login.
 */
export function buildOAuthStartUrl(
  provider: "google" | "facebook",
  redirect?: string,
): string {
  const params = new URLSearchParams({ client: "web" });
  if (redirect) {
    params.set("redirect", redirect);
  }
  return `${API_BASE_URL}/auth/oauth/${provider}?${params.toString()}`;
}
