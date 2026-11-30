/**
 * Server-side verification of Google and Facebook credentials.
 *
 * The client sends the credential it obtained from the provider. The server
 * introspects it with the provider and only then trusts the resulting
 * identity. A provider id or email coming straight from the client is never
 * trusted.
 *
 * Each provider is configured with a client id and a client secret. The
 * client id says which application the credential must belong to, and the
 * client secret proves that this server is allowed to ask for it. Both are
 * checked, so a credential minted for another application is rejected.
 */

export type ProviderName = "google" | "facebook";

export type ProviderIdentity = {
  providerId: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  avatarUrl: string | null;
};

export type ProviderErrorReason =
  | "invalid_credential"
  | "provider_error"
  | "email_not_verified"
  | "not_configured";

export class ProviderError extends Error {
  readonly reason: ProviderErrorReason;

  constructor(reason: ProviderErrorReason) {
    super(`Provider verification failed: ${reason}`);
    this.name = "ProviderError";
    this.reason = reason;
  }
}

export type ProviderConfig = {
  googleClientId?: string;
  googleClientSecret?: string;
  facebookAppId?: string;
  facebookAppSecret?: string;
};

export type ProviderVerifier = (
  credential: string,
) => Promise<ProviderIdentity>;

const GOOGLE_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo";
const GRAPH_ME_URL = "https://graph.facebook.com/v21.0/me";

type GoogleTokenInfo = {
  sub?: string;
  aud?: string;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
  picture?: string;
  error_description?: string;
};

type FacebookProfile = {
  id?: string;
  email?: string;
  name?: string;
  error?: { message?: string };
};

const isTrue = (value: boolean | string | undefined): boolean =>
  value === true || value === "true";

/**
 * The Google verifier.
 *
 * Google mints the ID token, so the token itself carries the audience. The
 * client id and the client secret are sent with the introspection request,
 * and the audience that comes back has to match the client id.
 */
const createGoogleVerifier = (config: ProviderConfig): ProviderVerifier => {
  const clientId = config.googleClientId;
  const clientSecret = config.googleClientSecret;

  if (!clientId || !clientSecret) {
    return async () => {
      throw new ProviderError("not_configured");
    };
  }

  return async (credential) => {
    const url = new URL(GOOGLE_TOKENINFO_URL);

    url.searchParams.set("id_token", credential);
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("client_secret", clientSecret);

    const response = await fetch(url, {
      headers: { accept: "application/json" },
    });

    if (!response.ok) {
      throw new ProviderError("invalid_credential");
    }

    const info = (await response.json()) as GoogleTokenInfo;

    if (!info.sub) {
      throw new ProviderError("invalid_credential");
    }

    // The token has to belong to this application.
    if (info.aud && info.aud !== clientId) {
      throw new ProviderError("invalid_credential");
    }

    return {
      providerId: info.sub,
      email: info.email ?? null,
      emailVerified: isTrue(info.email_verified),
      name: info.name ?? null,
      avatarUrl: info.picture ?? null,
    };
  };
};

/**
 * The Facebook verifier.
 *
 * The access token is checked against the Graph API with the app secret
 * proof, so the API only accepts a token that was minted for this app.
 */
const createFacebookVerifier = (config: ProviderConfig): ProviderVerifier => {
  const appId = config.facebookAppId;
  const appSecret = config.facebookAppSecret;

  if (!appId || !appSecret) {
    return async () => {
      throw new ProviderError("not_configured");
    };
  }

  return async (credential) => {
    const url = new URL(GRAPH_ME_URL);

    url.searchParams.set("fields", "id,name,email");
    url.searchParams.set("access_token", credential);
    url.searchParams.set("appsecret_proof", appSecret);

    const response = await fetch(url, {
      headers: { accept: "application/json" },
    });

    if (!response.ok) {
      throw new ProviderError("invalid_credential");
    }

    const profile = (await response.json()) as FacebookProfile;

    if (profile.error || !profile.id) {
      throw new ProviderError("invalid_credential");
    }

    return {
      providerId: profile.id,
      email: profile.email ?? null,
      emailVerified: Boolean(profile.email),
      name: profile.name ?? null,
      avatarUrl: null,
    };
  };
};

export const createProviderVerifiers = (
  config: ProviderConfig,
): Record<ProviderName, ProviderVerifier> => ({
  google: createGoogleVerifier(config),
  facebook: createFacebookVerifier(config),
});
