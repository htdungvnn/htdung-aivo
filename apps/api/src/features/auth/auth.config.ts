/**
 * Authentication configuration, resolved from Worker bindings.
 *
 * Secrets are provided through `wrangler secret put` and never appear in
 * source control. Numeric values come from `vars` so that behaviour is
 * configurable per environment without code changes.
 */

export type AuthClient = "web" | "mobile";

/**
 * The scopes AIVO asks Facebook for by default.
 *
 * `public_profile` is granted by every Meta app that offers Facebook Login,
 * so it is always safe to request. The `email` scope is different: it has to
 * be enabled for the app in the Meta dashboard, and an app that does not
 * offer it answers the consent screen with "Invalid Scopes: email" and
 * breaks the sign-in. The scope is therefore opt-in through the
 * `AUTH_FACEBOOK_SCOPES` binding and stays off until the Meta app actually
 * offers it.
 */
export const DEFAULT_FACEBOOK_SCOPES: readonly string[] = ["public_profile"];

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
  /**
   * The web origins CORS may answer.
   *
   * The CORS allowlist is a purpose of its own: a redirect path added to
   * `AUTH_WEB_ALLOWED_REDIRECTS` must never silently widen (or break) the
   * origins the browser client may call from. When the binding is absent the
   * redirect allowlist is used, which keeps the existing deployments working.
   */
  webAllowedOrigins: string[];
  mobileAllowedRedirects: string[];
  googleClientId: string | null;
  googleClientSecret: string | null;
  facebookClientId: string | null;
  facebookClientSecret: string | null;
  /**
   * The scopes requested in the Facebook consent screen.
   *
   * The `email` scope is only granted when the Meta app offers it, so the
   * default asks for the basic profile alone.
   */
  facebookScopes: string[];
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
 * Read the Facebook scopes from a configuration value.
 *
 * The value is a comma separated list. An empty or missing value falls back
 * to the default scopes.
 */
function readFacebookScopes(value: string | undefined): string[] {
  if (!value) {
    return [...DEFAULT_FACEBOOK_SCOPES];
  }
  const scopes = value
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  return scopes.length > 0 ? scopes : [...DEFAULT_FACEBOOK_SCOPES];
}

/**
 * Build the authentication configuration from the Worker environment.
 */
export function resolveAuthConfig(env: Record<string, unknown>): AuthConfig {
  const vars = env as Record<string, string | undefined>;

  const sessionSecret = vars["AUTH_SESSION_SECRET"] ?? "";

  if (sessionSecret.length === 0) {
    // The secret HMACs OTPs, session tokens, OAuth state and exchange codes.
    // Running without one is not a degraded mode: every token would be
    // verifiable by anyone, so the worker refuses to start instead.
    throw new Error(
      "AUTH_SESSION_SECRET is required. Set it with `wrangler secret put AUTH_SESSION_SECRET` or in `.dev.vars`.",
    );
  }

  return {
    sessionSecret,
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
    webAllowedOrigins: readList(
      vars["AUTH_WEB_ALLOWED_ORIGINS"] ??
        vars["AUTH_WEB_ALLOWED_REDIRECTS"],
    ),
    mobileAllowedRedirects: readList(vars["AUTH_MOBILE_ALLOWED_REDIRECTS"]),
    googleClientId: readOptional(vars["GOOGLE_CLIENT_ID"]),
    googleClientSecret: readOptional(vars["GOOGLE_CLIENT_SECRET"]),
    facebookClientId: readOptional(vars["FACEBOOK_CLIENT_ID"]),
    facebookClientSecret: readOptional(vars["FACEBOOK_CLIENT_SECRET"]),
    facebookScopes: readFacebookScopes(vars["AUTH_FACEBOOK_SCOPES"]),
    emailFrom: readOptional(vars["EMAIL_FROM"]),
    apiBaseUrl: (vars["AUTH_API_BASE_URL"] ?? "http://localhost:8787").replace(
      /\/+$/,
      "",
    ),
  };
}
