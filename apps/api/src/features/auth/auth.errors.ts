import type { AuthErrorCode } from "@aivo/types";

/**
 * A domain error that is safe to map onto a public API response.
 *
 * The `code` is part of the stable public contract; the message is written for
 * end users and must never contain internal details.
 */
export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly status: number;

  constructor(code: AuthErrorCode, message: string, status = 400) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.status = status;
  }
}

export const authErrors = {
  invalidRequest: (message = "The request is invalid.") =>
    new AuthError("INVALID_REQUEST", message, 400),
  rateLimited: (message = "Too many attempts. Please try again later.") =>
    new AuthError("RATE_LIMITED", message, 429),
  otpInvalid: (message = "The verification code is invalid.") =>
    new AuthError("OTP_INVALID", message, 400),
  otpExpired: (message = "The verification code has expired.") =>
    new AuthError("OTP_EXPIRED", message, 400),
  otpAttemptsExceeded: (
    message = "Too many incorrect attempts. Please request a new code.",
  ) => new AuthError("OTP_ATTEMPTS_EXCEEDED", message, 429),
  oauthFailed: (
    message = "We could not complete the sign-in with this provider.",
  ) => new AuthError("OAUTH_FAILED", message, 400),
  oauthStateInvalid: (
    message = "The sign-in request is invalid or has expired.",
  ) => new AuthError("OAUTH_STATE_INVALID", message, 400),
  sessionInvalid: (message = "Your session is no longer valid.") =>
    new AuthError("SESSION_INVALID", message, 401),
  sessionExpired: (
    message = "Your session has expired. Please sign in again.",
  ) => new AuthError("SESSION_EXPIRED", message, 401),
  internal: (message = "Something went wrong. Please try again.") =>
    new AuthError("AUTH_INTERNAL_ERROR", message, 500),
} as const;
