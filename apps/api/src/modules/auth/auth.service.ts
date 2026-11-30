/**
 * The authentication service.
 *
 * It owns the sign-in flows and the account-linking rules. The routes stay
 * thin: they validate the request, call into this service and map the result
 * to a response.
 */

import { createEmailSender, type EmailSender } from "./auth.email";
import { createOtpService, OtpError, type OtpService } from "./auth.otp";
import type { RateLimiter } from "./auth.otp";
import {
  createProviderVerifiers,
  ProviderError,
  type ProviderConfig,
  type ProviderName,
} from "./auth.provider";
import {
  createUserRepository,
  type User,
  type UserRepository,
} from "./auth.repository";
import { normalizeEmail } from "./auth.schema";
import {
  createTokenService,
  type AccessTokenClaims,
} from "./auth.token";

export type AuthSession = {
  accessToken: string;
  expiresIn: number;
  user: User;
};

export type AuthErrorReason =
  | "invalid_credential"
  | "not_found"
  | "email_taken"
  | "email_not_verified"
  | "provider_not_configured"
  | "rate_limited"
  | "otp_invalid";

export class AuthError extends Error {
  readonly reason: AuthErrorReason;

  constructor(reason: AuthErrorReason) {
    super(`Authentication failed: ${reason}`);
    this.name = "AuthError";
    this.reason = reason;
  }
};

export type AuthDependencies = {
  db: D1Database;
  kv: KVNamespace;
  secret: string;
  providerConfig?: ProviderConfig;
  emailSender?: EmailSender;
  rateLimiter?: RateLimiter;
};

export const createAuthService = (deps: AuthDependencies) => {
  const users = createUserRepository(deps.db);
  const tokens = createTokenService(deps.secret);
  const otp: OtpService = createOtpService(
    deps.kv,
    deps.secret,
    deps.rateLimiter,
  );
  const providers = createProviderVerifiers(deps.providerConfig ?? {});

  const newUserId = (): string => crypto.randomUUID();

  const issueSession = async (user: User): Promise<AuthSession> => {
    const accessToken = await tokens.issueAccessToken(user.id);

    return {
      accessToken,
      expiresIn: 60 * 60,
      user,
    };
  };

  /**
   * Creates the OTP and delivers it.
   *
   * The response never contains the code: revealing it would let anyone
   * bypass the email ownership check.
   */
  const requestOtp = async (
    email: string,
    identifier: string,
  ): Promise<void> => {
    try {
      await otp.checkRequestAllowed(email, identifier);
    } catch (error) {
      if (error instanceof OtpError) {
        throw new AuthError("rate_limited");
      }

      throw error;
    }

    const code = await otp.issue(email);

    if (!deps.emailSender) {
      return;
    }

    await deps.emailSender.sendOtp({
      to: normalizeEmail(email),
      code,
      expiresInMinutes: 5,
    });
  };

  /**
   * Verifies the OTP and signs the user in, creating the account on first use.
   */
  const verifyOtp = async (
    email: string,
    code: string,
    identifier: string,
  ): Promise<AuthSession> => {
    try {
      await otp.checkVerifyAllowed(email, identifier);
    } catch (error) {
      if (error instanceof OtpError) {
        throw new AuthError("rate_limited");
      }

      throw error;
    }

    try {
      await otp.verify(email, code);
    } catch (error) {
      if (error instanceof OtpError) {
        throw new AuthError(
          error.reason === "rate_limited" ? "rate_limited" : "otp_invalid",
        );
      }

      throw error;
    }

    const normalizedEmail = normalizeEmail(email);
    const existing = await users.findByEmail(normalizedEmail);

    const user =
      existing ??
      (await users.insertUser({
        id: newUserId(),
        email: normalizedEmail,
        name: null,
        avatarUrl: null,
        googleId: null,
        facebookId: null,
      }));

    return issueSession(user);
  };

  /**
   * Signs a user in with a Google or Facebook credential.
   *
   * The provider identity is resolved server-side. The account is matched by
   * provider id first. When the provider also reports a verified email, a
   * user who already owns that email is linked to the provider, so signing in
   * with Google and with email reaches the same account.
   */
  const signInWithProvider = async (
    provider: ProviderName,
    credential: string,
  ): Promise<AuthSession> => {
    let identity;

    try {
      identity = await providers[provider](credential);
    } catch (error) {
      if (error instanceof ProviderError) {
        throw new AuthError(
          error.reason === "not_configured"
            ? "provider_not_configured"
            : "invalid_credential",
        );
      }

      throw error;
    }

    const byProviderId =
      provider === "google"
        ? await users.findByGoogleId(identity.providerId)
        : await users.findByFacebookId(identity.providerId);

    if (byProviderId) {
      await users.updateProfile(byProviderId.id, {
        name: identity.name,
        avatarUrl: identity.avatarUrl,
      });

      return issueSession(byProviderId);
    }

    const normalizedEmail = identity.email
      ? normalizeEmail(identity.email)
      : null;

    if (!normalizedEmail) {
      // Without a verified email there is no safe way to tell whether this
      // is a returning user, so the account cannot be linked.
      throw new AuthError("email_not_verified");
    }

    if (!identity.emailVerified) {
      throw new AuthError("email_not_verified");
    }

    const byEmail = await users.findByEmail(normalizedEmail);

    if (byEmail) {
      if (provider === "google") {
        if (byEmail.googleId && byEmail.googleId !== identity.providerId) {
          throw new AuthError("email_taken");
        }

        await users.linkGoogleId(byEmail.id, identity.providerId);
      } else {
        if (byEmail.facebookId && byEmail.facebookId !== identity.providerId) {
          throw new AuthError("email_taken");
        }

        await users.linkFacebookId(byEmail.id, identity.providerId);
      }

      await users.updateProfile(byEmail.id, {
        name: identity.name,
        avatarUrl: identity.avatarUrl,
      });

      const refreshed = await users.findById(byEmail.id);

      return issueSession(refreshed ?? byEmail);
    }

    const created = await users.insertUser({
      id: newUserId(),
      email: normalizedEmail,
      name: identity.name,
      avatarUrl: identity.avatarUrl,
      googleId: provider === "google" ? identity.providerId : null,
      facebookId: provider === "facebook" ? identity.providerId : null,
    });

    return issueSession(created);
  };

  const getUser = async (userId: string): Promise<User> => {
    const user = await users.findById(userId);

    if (!user) {
      throw new AuthError("not_found");
    }

    return user;
  };

  const verifyAccessToken = async (
    token: string,
  ): Promise<AccessTokenClaims> => tokens.verifyAccessToken(token);

  return {
    requestOtp,
    verifyOtp,
    signInWithProvider,
    getUser,
    verifyAccessToken,
  };
};

export type AuthService = ReturnType<typeof createAuthService>;

export { createEmailSender };
