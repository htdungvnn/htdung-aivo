import { authErrors } from "../auth.errors";
import { DEFAULT_FACEBOOK_SCOPES } from "../auth.config";
import type { ProviderProfile } from "../identity.service";
import {
  fetchProviderToken,
  type OAuthProvider,
  type OAuthProviderConfig,
} from "./provider";

const AUTHORIZE_URL = "https://www.facebook.com/v21.0/dialog/oauth";
const TOKEN_URL = "https://graph.facebook.com/v21.0/oauth/access_token";
const USERINFO_URL = "https://graph.facebook.com/v21.0/me";

export type FacebookProviderConfig = OAuthProviderConfig & {
  /** The scopes requested in the consent screen. */
  scopes?: string[];
};

type FacebookUserInfo = {
  id?: string;
  email?: string;
  name?: string;
  picture?: { data?: { url?: string } };
};

/**
 * Facebook OAuth provider.
 *
 * Facebook does not expose a trustworthy `email_verified` flag through the
 * basic profile, so the email is always treated as unverified. An unverified
 * email never participates in account linking.
 */
export class FacebookProvider implements OAuthProvider {
  readonly provider = "facebook" as const;

  private readonly scopes: string[];

  constructor(private readonly config: FacebookProviderConfig) {
    this.scopes = config.scopes ?? [...DEFAULT_FACEBOOK_SCOPES];
  }

  buildAuthorizeUrl(state: string, redirectUri: string): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: this.scopes.join(","),
      state,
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

    const fields = ["id", "name", "picture.type(large)"];
    if (this.scopes.includes("email")) {
      fields.push("email");
    }

    const params = new URLSearchParams({
      fields: fields.join(","),
      access_token: accessToken,
    });
    const response = await fetch(`${USERINFO_URL}?${params.toString()}`);
    if (!response.ok) {
      throw authErrors.oauthFailed();
    }

    const info = (await response.json()) as FacebookUserInfo;
    if (!info.id) {
      throw authErrors.oauthFailed();
    }

    return {
      providerUserId: info.id,
      email: info.email ?? null,
      emailVerified: false,
      displayName: info.name ?? null,
      avatarUrl: info.picture?.data?.url ?? null,
    };
  }
}
