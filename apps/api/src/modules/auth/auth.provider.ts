/**
 * Server-side verification of Google and Facebook credentials.
 *
 * The client sends the credential it obtained from the provider. The server
 * introspects it with the provider and only then trusts the resulting
 * identity. A provider id or email coming straight from the client is never
 * trusted.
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

const verifyGoogle: ProviderVerifier = async (credential) => {
  const response = await fetch(
    `${GOOGLE_TOKENINFO_URL}?id_token=${encodeURIComponent(credential)}`,
    { headers: { accept: "application/json" } },
  );

  if (!response.ok) {
    throw new ProviderError("invalid_credential");
  }

  const info = (await response.json()) as GoogleTokenInfo;

  if (!info.sub) {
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

const verifyFacebook: ProviderVerifier = async (credential) => {
  const response = await fetch(
    `${GRAPH_ME_URL}?fields=id,name,email&access_token=${encodeURIComponent(credential)}`,
    { headers: { accept: "application/json" } },
  );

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
    // Facebook only returns an email it has already verified, and it only
    // returns one at all for accounts that share it with the app.
    emailVerified: Boolean(profile.email),
    name: profile.name ?? null,
    avatarUrl: null,
  };
};

export const createProviderVerifiers = (
  config: ProviderConfig,
): Record<ProviderName, ProviderVerifier> => ({
  google: async (credential) => {
    if (!config.googleClientId) {
      throw new ProviderError("not_configured");
    }

    return verifyGoogle(credential);
  },
  facebook: async (credential) => {
    if (!config.facebookAppId || !config.facebookAppSecret) {
      throw new ProviderError("not_configured");
    }

    return verifyFacebook(credential);
  },
});
