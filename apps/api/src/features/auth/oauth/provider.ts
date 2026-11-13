import type { AuthProvider } from "@aivo/types";

import { authErrors } from "../auth.errors";
import type { ProviderProfile } from "../identity.service";

/**
 * The contract every OAuth provider implements.
 *
 * Providers never expose their client secret to the client applications.
 */
export interface OAuthProvider {
  readonly provider: AuthProvider;
  /** Build the URL the user is redirected to in order to grant permission. */
  buildAuthorizeUrl(state: string, redirectUri: string): string;
  /** Exchange the authorization code for a verified provider identity. */
  exchangeCode(code: string, redirectUri: string): Promise<ProviderProfile>;
}

/** The configuration required by a provider. */
export type OAuthProviderConfig = {
  clientId: string;
  clientSecret: string;
};

/**
 * Exchange an authorization code for a provider access token.
 */
export async function fetchProviderToken(options: {
  tokenUrl: string;
  body: URLSearchParams;
  headers?: Record<string, string>;
}): Promise<string> {
  const response = await fetch(options.tokenUrl, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      accept: "application/json",
      ...options.headers,
    },
    body: options.body.toString(),
  });

  if (!response.ok) {
    throw authErrors.oauthFailed();
  }

  const payload = (await response.json()) as { access_token?: string };
  if (!payload.access_token) {
    throw authErrors.oauthFailed();
  }
  return payload.access_token;
}
