import type { AuthConfig } from "../../src/features/auth/auth.config";
import { resolveAuthConfig } from "../../src/features/auth/auth.config";

/**
 * Build a deterministic auth configuration for tests.
 */
export function createTestConfig(
  overrides: Partial<AuthConfig> = {},
): AuthConfig {
  const base = resolveAuthConfig({
    AUTH_SESSION_SECRET: "test-session-secret",
    AUTH_SESSION_TTL_MINUTES: "60",
    AUTH_OTP_TTL_MINUTES: "5",
    AUTH_OTP_MAX_ATTEMPTS: "5",
    AUTH_OTP_RESEND_COOLDOWN_SECONDS: "60",
    AUTH_OAUTH_STATE_TTL_SECONDS: "600",
    AUTH_EXCHANGE_CODE_TTL_SECONDS: "120",
    AUTH_SESSION_COOKIE_NAME: "aivo_session",
    AUTH_WEB_ALLOWED_REDIRECTS: "http://localhost:5173",
    AUTH_MOBILE_ALLOWED_REDIRECTS: "aivo://auth/callback",
    AUTH_API_BASE_URL: "http://localhost:8787",
  });

  return { ...base, ...overrides };
}
