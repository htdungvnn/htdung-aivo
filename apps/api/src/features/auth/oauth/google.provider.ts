import { authErrors } from "../auth.errors";
import type { ProviderProfile } from "../identity.service";
import {
  fetchProviderToken,
  type OAuthProvider,
  type OAuthProviderConfig,
} from "./provider";

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

type GoogleUserInfo = {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

/**
 * Google OAuth provider.
 *
 * `email_verified` is only trusted when Google explicitly reports it.
 */
export class GoogleProvider implements OAuthProvider {
  readonly provider = "google" as const;

  constructor(private readonly config: OAuthProviderConfig) {}

  buildAuthorizeUrl(state: string, redirectUri: string): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      access_type: "offline",
      prompt: "select_account",
    });
    return `${AUTHORIZE_URL}?${params.toString()}`;
  }

  async exchangeCode(
    code: string,
    redirectUri: string,
  ): Promise<ProviderProfile> {
    const accessToken = await fetchProviderToken({
      tokenUrl: TOKEN_URL,
      body: new URLSearchParams({
        code,
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const response = await fetch(USERINFO_URL, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) {
      throw authErrors.oauthFailed();
    }

    const info = (await response.json()) as GoogleUserInfo;
    if (!info.sub) {
      throw authErrors.oauthFailed();
    }

    return {
      providerUserId: info.sub,
      email: info.email ?? null,
      emailVerified: info.email_verified === true,
      displayName: info.name ?? null,
      avatarUrl: info.picture ?? null,
    };
  }
}
