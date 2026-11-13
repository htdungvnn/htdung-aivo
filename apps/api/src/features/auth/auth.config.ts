/**
 * Authentication configuration, resolved from Worker bindings.
 *
 * Secrets are provided through `wrangler secret put` and never appear in
 * source control. Numeric values come from `vars` so that behaviour is
 * configurable per environment without code changes.
 */

export type AuthClient = "web" | "mobile";

export type AuthConfig = {
  /** HMAC secret used to hash OTPs, session tokens, OAuth state and codes. */
  sessionSecret: string;
  sessionTtlMinutes: number;
  otpTtlMinutes: number;
  otpMaxAttempts: number;
  otpResendCooldownSeconds: number;
  oauthStateTtlSeconds: number;
  exchangeCodeTtlSeconds: number;
  sessionCookieName: string;
  webAllowedRedirects: string[];
  mobileAllowedRedirects: string[];
  googleClientId: string | null;
  googleClientSecret: string | null;
  facebookClientId: string | null;
  facebookClientSecret: string | null;
  emailFrom: string | null;
  /** The public base URL of this API, used to build OAuth callback URLs. */
  apiBaseUrl: string;
};

function readNumber(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readList(value: string | undefined): string[] {
  if (!value) {
    return [];
  }
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function readOptional(value: string | undefined): string | null {
  return value && value.length > 0 ? value : null;
}

/**
 * Build the authentication configuration from the Worker environment.
 */
export function resolveAuthConfig(env: Record<string, unknown>): AuthConfig {
  const vars = env as Record<string, string | undefined>;

  return {
    sessionSecret: vars["AUTH_SESSION_SECRET"] ?? "",
    sessionTtlMinutes: readNumber(
      vars["AUTH_SESSION_TTL_MINUTES"],
      60 * 24 * 7,
    ),
    otpTtlMinutes: readNumber(vars["AUTH_OTP_TTL_MINUTES"], 5),
    otpMaxAttempts: readNumber(vars["AUTH_OTP_MAX_ATTEMPTS"], 5),
    otpResendCooldownSeconds: readNumber(
      vars["AUTH_OTP_RESEND_COOLDOWN_SECONDS"],
      60,
    ),
    oauthStateTtlSeconds: readNumber(vars["AUTH_OAUTH_STATE_TTL_SECONDS"], 600),
    exchangeCodeTtlSeconds: readNumber(
      vars["AUTH_EXCHANGE_CODE_TTL_SECONDS"],
      120,
    ),
    sessionCookieName: vars["AUTH_SESSION_COOKIE_NAME"] ?? "aivo_session",
    webAllowedRedirects: readList(vars["AUTH_WEB_ALLOWED_REDIRECTS"]),
    mobileAllowedRedirects: readList(vars["AUTH_MOBILE_ALLOWED_REDIRECTS"]),
    googleClientId: readOptional(vars["GOOGLE_CLIENT_ID"]),
    googleClientSecret: readOptional(vars["GOOGLE_CLIENT_SECRET"]),
    facebookClientId: readOptional(vars["FACEBOOK_CLIENT_ID"]),
    facebookClientSecret: readOptional(vars["FACEBOOK_CLIENT_SECRET"]),
    emailFrom: readOptional(vars["EMAIL_FROM"]),
    apiBaseUrl: (vars["AUTH_API_BASE_URL"] ?? "http://localhost:8787").replace(
      /\/+$/,
      "",
    ),
  };
}
