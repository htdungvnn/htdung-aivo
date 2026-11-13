import type { AuthProvider } from "@aivo/types";

import type { AuthRepository } from "../../../db/types";
import type { AuthClient, AuthConfig } from "../auth.config";
import { authErrors } from "../auth.errors";
import { generateToken, hashToken } from "../crypto";
import { IdentityService } from "../identity.service";
import { SessionService } from "../session.service";
import type { OAuthProvider } from "./provider";

export type OAuthServiceContext = {
  config: AuthConfig;
  repository: AuthRepository;
  /**
   * The configured OAuth providers.
   *
   * A provider is only present when its client credentials are configured, so the
   * map is partial and every lookup must handle a missing provider.
   */
  providers: Partial<Record<AuthProvider, OAuthProvider>>;
  now: () => Date;
};

export type OAuthStart = {
  /** The URL the user must be redirected to. */
  authorizeUrl: string;
  /** The OAuth `state` value, hashed before it is stored. */
  state: string;
};

export type OAuthCallbackResult = {
  userId: string;
  isNewUser: boolean;
  sessionId: string;
  sessionToken: string;
  postAuthRedirect: string;
  client: AuthClient;
  redirectUri: string;
};

/**
 * OAuth login transactions.
 *
 * The `state` value is cryptographically random, short lived, single use and
 * bound to the login transaction. Redirect destinations are validated against
 * an allowlist.
 */
export class OAuthService {
  constructor(private readonly ctx: OAuthServiceContext) {}

  /**
   * Whether a provider is configured.
   *
   * A provider is only present when its client credentials are configured, so
   * an unknown provider is a client error rather than a server error.
   */
  hasProvider(provider: AuthProvider): boolean {
    return this.ctx.providers[provider] !== undefined;
  }

  /**
   * Begin an OAuth login transaction.
   */
  async start(options: {
    provider: AuthProvider;
    client: AuthClient;
    postAuthRedirect: string | null;
  }): Promise<OAuthStart> {
    const provider = this.ctx.providers[options.provider];
    if (!provider) {
      throw authErrors.oauthFailed();
    }

    const state = generateToken();
    const redirectUri = this.buildRedirectUri(options.provider);
    const now = this.ctx.now();

    await this.ctx.repository.createOAuthState({
      id: generateToken(16),
      stateHash: await hashToken(this.ctx.config.sessionSecret, state),
      provider: options.provider,
      client: options.client,
      redirectUri,
      postAuthRedirect: options.postAuthRedirect ?? "",
      expiresAt: new Date(
        now.getTime() + this.ctx.config.oauthStateTtlSeconds * 1000,
      ).toISOString(),
      now: now.toISOString(),
    });

    return {
      authorizeUrl: provider.buildAuthorizeUrl(state, redirectUri),
      state,
    };
  }

  /**
   * Complete an OAuth login transaction.
   *
   * @throws AuthError `OAUTH_STATE_INVALID` when the state is unknown, expired
   * or already used.
   */
  async callback(options: {
    provider: AuthProvider;
    state: string;
    code: string;
  }): Promise<OAuthCallbackResult> {
    const now = this.ctx.now();
    const stateHash = await hashToken(
      this.ctx.config.sessionSecret,
      options.state,
    );
    const row = await this.ctx.repository.findOAuthStateByHash(stateHash);

    if (!row) {
      throw authErrors.oauthStateInvalid();
    }
    if (row.consumedAt) {
      throw authErrors.oauthStateInvalid();
    }
    if (new Date(row.expiresAt).getTime() <= now.getTime()) {
      throw authErrors.oauthStateInvalid();
    }
    if (row.provider !== options.provider) {
      throw authErrors.oauthStateInvalid();
    }

    // The state is consumed exactly once.
    const consumed = await this.ctx.repository.consumeOAuthState(
      row.id,
      now.toISOString(),
    );
    if (!consumed) {
      throw authErrors.oauthStateInvalid();
    }

    const provider = this.ctx.providers[options.provider];
    if (!provider) {
      throw authErrors.oauthFailed();
    }

    const profile = await provider.exchangeCode(options.code, row.redirectUri);

    const identities = new IdentityService({
      repository: this.ctx.repository,
      now: this.ctx.now,
    });
    const { user, isNewUser } = await identities.resolveForProvider(
      options.provider,
      profile,
    );

    const sessions = new SessionService({
      config: this.ctx.config,
      repository: this.ctx.repository,
      now: this.ctx.now,
    });
    const { session, token } = await sessions.create(user.id);

    return {
      userId: user.id,
      isNewUser,
      sessionId: session.id,
      sessionToken: token,
      postAuthRedirect: row.postAuthRedirect,
      client: row.client as AuthClient,
      redirectUri: row.redirectUri,
    };
  }

  /**
   * Build the provider callback URL for this API.
   */
  buildRedirectUri(provider: AuthProvider): string {
    return `${this.ctx.config.apiBaseUrl}/auth/oauth/${provider}/callback`;
  }
}
