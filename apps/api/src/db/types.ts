import type { AuthProvider } from "@aivo/types";

/** A user record as stored in D1. */
export type UserRow = {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

/** An identity record as stored in D1. */
export type IdentityRow = {
  id: string;
  userId: string;
  provider: AuthProvider;
  providerUserId: string;
  email: string | null;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
};

/** A session record as stored in D1. The raw token is never stored. */
export type SessionRow = {
  id: string;
  userId: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** An OTP challenge record as stored in D1. */
export type OtpChallengeRow = {
  id: string;
  email: string;
  codeHash: string;
  expiresAt: string;
  attempts: number;
  consumedAt: string | null;
  createdAt: string;
};

/** A one-time OAuth state record as stored in D1. */
export type OAuthStateRow = {
  id: string;
  provider: AuthProvider;
  client: string;
  redirectUri: string;
  postAuthRedirect: string;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
};

/** A one-time exchange code record as stored in D1. */
export type ExchangeCodeRow = {
  id: string;
  sessionId: string;
  userId: string;
  redirectUri: string;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
};

/** Data that must be provided when creating a user. */
export type CreateUserInput = {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  now: string;
};

/** Data that must be provided when creating an identity. */
export type CreateIdentityInput = {
  id: string;
  userId: string;
  provider: AuthProvider;
  providerUserId: string;
  email: string | null;
  emailVerified: boolean;
  now: string;
};

/** Data that must be provided when creating a session. */
export type CreateSessionInput = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  now: string;
};

/** Data that must be provided when creating an OTP challenge. */
export type CreateOtpChallengeInput = {
  id: string;
  email: string;
  codeHash: string;
  expiresAt: string;
  now: string;
};

/** Data that must be provided when creating an OAuth state. */
export type CreateOAuthStateInput = {
  id: string;
  stateHash: string;
  provider: AuthProvider;
  client: string;
  redirectUri: string;
  postAuthRedirect: string;
  expiresAt: string;
  now: string;
};

/** Data that must be provided when creating an exchange code. */
export type CreateExchangeCodeInput = {
  id: string;
  codeHash: string;
  sessionId: string;
  userId: string;
  redirectUri: string;
  expiresAt: string;
  now: string;
};

/**
 * The persistence contract for the authentication domain.
 *
 * The API never talks to D1 directly; it always goes through this interface so
 * that the domain can be tested without a database.
 */
export interface AuthRepository {
  findUserById(id: string): Promise<UserRow | null>;
  findUserByEmail(email: string): Promise<UserRow | null>;
  createUser(input: CreateUserInput): Promise<UserRow>;

  findIdentity(provider: AuthProvider, providerUserId: string): Promise<IdentityRow | null>;
  findIdentityByUserAndProvider(userId: string, provider: AuthProvider): Promise<IdentityRow | null>;
  createIdentity(input: CreateIdentityInput): Promise<IdentityRow>;

  createSession(input: CreateSessionInput): Promise<SessionRow>;
  findSessionByTokenHash(tokenHash: string): Promise<SessionRow | null>;
  revokeSession(id: string, now: string): Promise<void>;

  createOtpChallenge(input: CreateOtpChallengeInput): Promise<OtpChallengeRow>;
  /**
   * Find the most recent challenge for an email that has not been consumed.
   *
   * Expired challenges are returned so that the service can distinguish an
   * expired code from an invalid one.
   */
  findLatestOtpChallenge(email: string): Promise<OtpChallengeRow | null>;
  incrementOtpAttempts(id: string): Promise<number>;
  consumeOtpChallenge(id: string, now: string): Promise<void>;

  createOAuthState(input: CreateOAuthStateInput): Promise<void>;
  findOAuthStateByHash(stateHash: string): Promise<OAuthStateRow | null>;
  consumeOAuthState(id: string, now: string): Promise<boolean>;

  createExchangeCode(input: CreateExchangeCodeInput): Promise<void>;
  findExchangeCodeByHash(codeHash: string): Promise<ExchangeCodeRow | null>;
  consumeExchangeCode(id: string, now: string): Promise<boolean>;
}

/** The persistence contract for rate limiting. */
export interface RateLimitRepository {
  /**
   * Consume one unit from a bucket.
   *
   * @returns `allowed` is false when the bucket limit has been exceeded.
   */
  consume(
    bucket: string,
    key: string,
    limit: number,
    windowMs: number,
    now: number
  ): Promise<{ allowed: boolean; remaining: number }>;
}
