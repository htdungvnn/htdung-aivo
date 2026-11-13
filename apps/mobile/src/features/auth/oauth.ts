import * as WebBrowser from "expo-web-browser";

import { buildOAuthStartUrl } from "./api";
import { MOBILE_REDIRECT_URI } from "./constants";
import { parseExchangeCode } from "./exchange";

/**
 * The OAuth providers the mobile app supports.
 *
 * AIVO intentionally offers no password, Apple or magic-link sign-in.
 */
export type OAuthProvider = "google" | "facebook";

/** The outcome of an OAuth attempt. */
export type OAuthOutcome =
  | { type: "success"; code: string }
  | { type: "cancelled" }
  | { type: "failed"; message: string };

/**
 * Run the OAuth login flow for a provider.
 *
 * The Auth Service performs the actual OAuth handshake and validates the
 * provider response. The app only opens the browser session and reads the
 * single-use code from the approved deep link.
 */
export async function startOAuth(
  provider: OAuthProvider,
): Promise<OAuthOutcome> {
  const startUrl = buildOAuthStartUrl(provider);

  let result: WebBrowser.WebBrowserAuthSessionResult;
  try {
    result = await WebBrowser.openAuthSessionAsync(
      startUrl,
      MOBILE_REDIRECT_URI,
      {
        preferEphemeralSession: true,
      },
    );
  } catch (error) {
    return {
      type: "failed",
      message:
        error instanceof Error
          ? error.message
          : "The sign-in browser could not be opened. Please try again.",
    };
  }

  if (result.type !== "success") {
    return { type: "cancelled" };
  }

  const code = parseExchangeCode(result.url);
  if (!code) {
    return {
      type: "failed",
      message: "The sign-in link is no longer valid. Please try again.",
    };
  }

  return { type: "success", code };
}
