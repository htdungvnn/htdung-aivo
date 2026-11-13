import type { AuthErrorCode, AuthUser } from "@aivo/types";

import { API_BASE_URL, MOBILE_REDIRECT_URI } from "./constants";

/**
 * The mobile client for the AIVO Auth API.
 *
 * The mobile app never talks to the authentication database directly; the Auth
 * Service is the only authority for authentication, session creation and
 * session revocation.
 */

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
 * Unknown failures are reported as `AUTH_INTERNAL_ERROR` so the client never
 * depends on the server's internal error format.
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

/** The response of `POST /auth/email/otp/verify`. */
export type VerifyOtpResponse = {
  user: AuthUser;
  isNewUser: boolean;
  session: { id: string; expiresAt: string };
  /** Only present for mobile clients, which cannot use an HttpOnly cookie. */
  token?: string;
};

/** The response of `GET /auth/session`. */
export type SessionResponse = {
  user: AuthUser;
  session: { id: string; expiresAt: string };
};

/** The response of `POST /auth/session/exchange`. */
export type ExchangeCodeResponse = {
  token: string;
  expiresAt: string;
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
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    throw await toAuthApiError(response);
  }
}

/**
 * Verify an OTP code.
 *
 * The request declares the `mobile` client so the API returns the session
 * token in the body instead of setting an HttpOnly cookie, which a React
 * Native client cannot use.
 */
export async function verifyOtp(
  email: string,
  code: string,
): Promise<VerifyOtpResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/email/otp/verify`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, code, client: "mobile" }),
  });

  if (!response.ok) {
    throw await toAuthApiError(response);
  }

  return (await response.json()) as VerifyOtpResponse;
}

/**
 * Exchange a one-time OAuth code for a session token.
 *
 * The code can only be redeemed once; the API rejects a second attempt.
 */
export async function exchangeCode(
  code: string,
): Promise<ExchangeCodeResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/session/exchange`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code }),
  });

  if (!response.ok) {
    throw await toAuthApiError(response);
  }

  return (await response.json()) as ExchangeCodeResponse;
}

/**
 * Read the current session.
 *
 * The session token is sent as a bearer credential because a React Native
 * client has no cookie jar.
 */
export async function getSession(token: string): Promise<SessionResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/session`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toAuthApiError(response);
  }

  return (await response.json()) as SessionResponse;
}

/**
 * Revoke the current session.
 */
export async function logout(token: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok && response.status !== 204) {
    throw await toAuthApiError(response);
  }
}

/**
 * Build the URL that starts a provider login.
 *
 * The redirect is the approved mobile deep link; the API validates it against
 * its own allowlist and ignores anything it does not recognise.
 */
export function buildOAuthStartUrl(provider: "google" | "facebook"): string {
  const params = new URLSearchParams({
    client: "mobile",
    redirect: MOBILE_REDIRECT_URI,
  });
  return `${API_BASE_URL}/auth/oauth/${provider}?${params.toString()}`;
}
