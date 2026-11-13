/**
 * Mobile authentication constants.
 *
 * The mobile app never makes authentication decisions on its own; it only
 * needs to know where the Auth Service lives and which deep link the Auth
 * Service is allowed to redirect back to.
 */

/**
 * Remove the trailing slashes of a base url.
 *
 * The base url comes from an environment variable that a human writes, so it
 * may end with a slash. A path is then appended to it, and `https://host/` plus
 * `/nutrition/today` would become `https://host//nutrition/today`, which the
 * Worker answers with a 404.
 */
export function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

/** The public base URL of the AIVO Auth API. */
export const API_BASE_URL = normalizeBaseUrl(
  process.env["EXPO_PUBLIC_AIVO_API_URL"] ?? "http://localhost:8787",
);

/**
 * The deep link the Auth Service redirects to after a successful OAuth login.
 *
 * This value must be present in the API's `AUTH_MOBILE_ALLOWED_REDIRECTS`
 * allowlist, otherwise the API rejects the post-authentication redirect.
 *
 * The value comes from the environment, so a build can point at another deep
 * link without a code change. It is a public value: the API validates it
 * against its own allowlist.
 */
export const MOBILE_REDIRECT_URI =
  process.env["EXPO_PUBLIC_AIVO_REDIRECT_URI"] ?? "aivo://auth/callback";

/** The number of digits in an email verification code. */
export const OTP_LENGTH = 6;

/** The number of seconds the user must wait before requesting a new code. */
export const RESEND_COOLDOWN_SECONDS = 60;

/** The key under which the session token is stored in the device keychain. */
export const SESSION_TOKEN_KEY = "aivo_session_token";
