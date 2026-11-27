/**
 * Shared authentication contracts for AIVO.
 *
 * These types are the stable cross-application surface for authentication.
 * Server implementation details must never be expressed here.
 */

import type { AnalysisErrorCode } from "./analysis";
import type { BodyErrorCode } from "./body";
import type { CoachErrorCode } from "./coach";
import type { DashboardErrorCode } from "./dashboard";
import type { MissionsErrorCode } from "./missions";
import type { OnboardingErrorCode } from "./onboarding";
import type { ProfileErrorCode } from "./profile";
import type { NutritionErrorCode } from "./nutrition";
import type { ScheduleErrorCode } from "./schedule";
import type { SubscriptionErrorCode } from "./subscription";
import type { WeeklyReportErrorCode } from "./weekly-report";

/** Identity providers supported by AIVO. */
export type AuthProvider = "google" | "facebook" | "email";

/** The authenticated AIVO user. */
export type AuthUser = {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * A provider identity bound to an AIVO user.
 *
 * One AIVO user may own several identities (Google + Facebook + Email).
 */
export type AuthIdentity = {
  id: string;
  userId: string;
  provider: AuthProvider;
  providerUserId: string;
  email: string | null;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
};

/**
 * One identity of the user, as the clients show it.
 *
 * The identifier of the provider is never part of the contract: it belongs
 * to the provider and AIVO has no use for it.
 */
export type AuthIdentitySummary = {
  provider: AuthProvider;
  email: string | null;
  emailVerified: boolean;
  createdAt: string;
};

/** The response of `GET /auth/identities`. */
export type AuthIdentitiesResponse = {
  identities: AuthIdentitySummary[];
};

/** A server-side session. */
export type AuthSession = {
  id: string;
  userId: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** The result of a successful authentication. */
export type AuthResult = {
  user: AuthUser;
  session: AuthSession;
  /** True when the user was created by this authentication. */
  isNewUser: boolean;
};

/** Request payload for requesting an email OTP. */
export type RequestOtpInput = {
  email: string;
};

/** Request payload for verifying an email OTP. */
export type VerifyOtpInput = {
  email: string;
  code: string;
};

/** Request payload for exchanging a one-time OAuth code for a session. */
export type ExchangeCodeInput = {
  code: string;
};

/**
 * Stable, public authentication error codes.
 *
 * These are safe to expose to clients. Internal failures must always map to
 * `AUTH_INTERNAL_ERROR` instead of leaking implementation details.
 */
export type AuthErrorCode =
  | "INVALID_REQUEST"
  | "RATE_LIMITED"
  | "OTP_INVALID"
  | "OTP_EXPIRED"
  | "OTP_ATTEMPTS_EXCEEDED"
  | "OAUTH_FAILED"
  | "OAUTH_STATE_INVALID"
  | "SESSION_INVALID"
  | "SESSION_EXPIRED"
  | "AUTH_INTERNAL_ERROR";

/** The public shape of an authentication error response. */
export type AuthErrorResponse = {
  error: {
    code: AuthErrorCode;
    message: string;
  };
};

/** The client-side authentication state machine. */
export type AuthState =
  "unknown" | "unauthenticated" | "authenticating" | "authenticated";

/** Every public error code the API can return. */
export type ApiErrorCode =
  | AnalysisErrorCode
  | AuthErrorCode
  | BodyErrorCode
  | DashboardErrorCode
  | MissionsErrorCode
  | OnboardingErrorCode
  | NutritionErrorCode
  | CoachErrorCode
  | ProfileErrorCode
  | ScheduleErrorCode
  | SubscriptionErrorCode
  | WeeklyReportErrorCode;

export * from "./analysis";
export * from "./body";
export * from "./coach";
export * from "./copy";
export * from "./dashboard";
export * from "./exercise-guide";
export * from "./health";
export * from "./missions";
export * from "./navigation";
export * from "./onboarding";
export * from "./profile";
export * from "./program";
export * from "./nutrition";
export * from "./schedule";
export * from "./subscription";
export * from "./weekly-report";