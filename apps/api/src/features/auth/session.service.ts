import type { AuthSession, AuthUser } from "@aivo/types";

import type { AuthRepository, SessionRow, UserRow } from "../../db/types";
import type { AuthConfig } from "./auth.config";
import { authErrors } from "./auth.errors";
import { generateToken, hashToken, timingSafeEqual } from "./crypto";

/** The context required to run the session service. */
export type SessionServiceContext = {
  config: Pick<AuthConfig, "sessionSecret" | "sessionTtlMinutes">;
  repository: AuthRepository;
  now: () => Date;
};

export type SessionValidation = {
  user: AuthUser;
  session: AuthSession;
};

function toUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    avatarUrl: row.avatarUrl,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toSession(row: SessionRow): AuthSession {
  return {
    id: row.id,
    userId: row.userId,
    expiresAt: row.expiresAt,
    revokedAt: row.revokedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Server side session management.
 *
 * The server is the only authority for authentication state. The raw session
 * token is returned to the caller exactly once, when it is created; only its
 * hash is stored.
 */
export class SessionService {
  constructor(private readonly ctx: SessionServiceContext) {}

  /**
   * Create a new session for a user and return the raw token.
   *
   * The raw token is never persisted.
   */
  async create(
    userId: string,
  ): Promise<{ session: AuthSession; token: string }> {
    const token = generateToken();
    const tokenHash = await hashToken(this.ctx.config.sessionSecret, token);
    const now = this.ctx.now();
    const expiresAt = new Date(
      now.getTime() + this.ctx.config.sessionTtlMinutes * 60_000,
    ).toISOString();

    const row = await this.ctx.repository.createSession({
      id: generateToken(16),
      userId,
      tokenHash,
      expiresAt,
      now: now.toISOString(),
    });

    return { session: toSession(row), token };
  }

  /**
   * Validate a session token.
   *
   * @throws AuthError `SESSION_INVALID` when the token is unknown or revoked,
   * `SESSION_EXPIRED` when the session is past its expiry.
   */
  async validate(token: string): Promise<SessionValidation> {
    if (!token) {
      throw authErrors.sessionInvalid();
    }

    const tokenHash = await hashToken(this.ctx.config.sessionSecret, token);
    const row = await this.ctx.repository.findSessionByTokenHash(tokenHash);
    if (!row) {
      throw authErrors.sessionInvalid();
    }
    if (row.revokedAt) {
      throw authErrors.sessionInvalid();
    }
    if (new Date(row.expiresAt).getTime() <= this.ctx.now().getTime()) {
      throw authErrors.sessionExpired();
    }

    const user = await this.ctx.repository.findUserById(row.userId);
    if (!user) {
      throw authErrors.sessionInvalid();
    }

    return { user: toUser(user), session: toSession(row) };
  }

  /**
   * Revoke a session. Logout must always invalidate the server side session.
   */
  async revoke(token: string): Promise<void> {
    if (!token) {
      return;
    }
    const tokenHash = await hashToken(this.ctx.config.sessionSecret, token);
    const row = await this.ctx.repository.findSessionByTokenHash(tokenHash);
    if (!row || row.revokedAt) {
      return;
    }
    await this.ctx.repository.revokeSession(
      row.id,
      this.ctx.now().toISOString(),
    );
  }
}

/**
 * Compare a session token with a stored hash in constant time.
 */
export async function tokenMatchesHash(
  secret: string,
  token: string,
  storedHash: string,
): Promise<boolean> {
  const computed = await hashToken(secret, token);
  return timingSafeEqual(computed, storedHash);
}
