import type { AuthProvider } from "@aivo/types";

import type {
  AuthRepository,
  CreateExchangeCodeInput,
  CreateIdentityInput,
  CreateOAuthStateInput,
  CreateOtpChallengeInput,
  CreateSessionInput,
  CreateUserInput,
  ExchangeCodeRow,
  IdentityRow,
  OAuthStateRow,
  OtpChallengeRow,
  SessionRow,
  UserRow,
} from "../types";

import { firstRow } from "./shared";

const userColumns = `id, email, display_name, avatar_url, created_at, updated_at`;
const identityColumns = `id, user_id, provider, provider_user_id, email, email_verified, created_at, updated_at`;
const sessionColumns = `id, user_id, expires_at, revoked_at, created_at, updated_at`;
const otpColumns = `id, email, code_hash, expires_at, attempts, consumed_at, created_at`;
const oauthStateColumns = `id, provider, client, redirect_uri, post_auth_redirect, expires_at, consumed_at, created_at`;
const exchangeCodeColumns = `id, session_id, user_id, redirect_uri, expires_at, consumed_at, created_at`;

function mapUser(row: Record<string, unknown>): UserRow {
  return {
    id: String(row["id"]),
    email: (row["email"] as string | null) ?? null,
    displayName: (row["display_name"] as string | null) ?? null,
    avatarUrl: (row["avatar_url"] as string | null) ?? null,
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

function mapIdentity(row: Record<string, unknown>): IdentityRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    provider: String(row["provider"]) as AuthProvider,
    providerUserId: String(row["provider_user_id"]),
    email: (row["email"] as string | null) ?? null,
    emailVerified: Number(row["email_verified"]) === 1,
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

function mapSession(row: Record<string, unknown>): SessionRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    expiresAt: String(row["expires_at"]),
    revokedAt: (row["revoked_at"] as string | null) ?? null,
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

function mapOtpChallenge(row: Record<string, unknown>): OtpChallengeRow {
  return {
    id: String(row["id"]),
    email: String(row["email"]),
    codeHash: String(row["code_hash"]),
    expiresAt: String(row["expires_at"]),
    attempts: Number(row["attempts"]),
    consumedAt: (row["consumed_at"] as string | null) ?? null,
    createdAt: String(row["created_at"]),
  };
}

function mapOAuthState(row: Record<string, unknown>): OAuthStateRow {
  return {
    id: String(row["id"]),
    provider: String(row["provider"]) as AuthProvider,
    client: String(row["client"]),
    redirectUri: String(row["redirect_uri"]),
    postAuthRedirect: String(row["post_auth_redirect"]),
    expiresAt: String(row["expires_at"]),
    consumedAt: (row["consumed_at"] as string | null) ?? null,
    createdAt: String(row["created_at"]),
  };
}

function mapExchangeCode(row: Record<string, unknown>): ExchangeCodeRow {
  return {
    id: String(row["id"]),
    sessionId: String(row["session_id"]),
    userId: String(row["user_id"]),
    redirectUri: String(row["redirect_uri"]),
    expiresAt: String(row["expires_at"]),
    consumedAt: (row["consumed_at"] as string | null) ?? null,
    createdAt: String(row["created_at"]),
  };
}

/**
 * Create the D1 backed authentication repository.
 *
 * All statements use bound parameters; no user input is ever interpolated
 * into SQL.
 */
export function createD1AuthRepository(db: D1Database): AuthRepository {
  return {
    async findUserById(id: string): Promise<UserRow | null> {
      const result = await db
        .prepare(`SELECT ${userColumns} FROM auth_user WHERE id = ?1`)
        .bind(id)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapUser(row) : null;
    },

    async findUserByEmail(email: string): Promise<UserRow | null> {
      const result = await db
        .prepare(`SELECT ${userColumns} FROM auth_user WHERE email = ?1`)
        .bind(email)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapUser(row) : null;
    },

    async createUser(input: CreateUserInput): Promise<UserRow> {
      await db
        .prepare(
          `INSERT INTO auth_user (id, email, display_name, avatar_url, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
        )
        .bind(
          input.id,
          input.email,
          input.displayName,
          input.avatarUrl,
          input.now,
          input.now,
        )
        .run();
      return {
        id: input.id,
        email: input.email,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        createdAt: input.now,
        updatedAt: input.now,
      };
    },

    async findIdentity(
      provider: AuthProvider,
      providerUserId: string,
    ): Promise<IdentityRow | null> {
      const result = await db
        .prepare(
          `SELECT ${identityColumns} FROM auth_identity
           WHERE provider = ?1 AND provider_user_id = ?2`,
        )
        .bind(provider, providerUserId)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapIdentity(row) : null;
    },

    async findIdentityByUserAndProvider(
      userId: string,
      provider: AuthProvider,
    ): Promise<IdentityRow | null> {
      const result = await db
        .prepare(
          `SELECT ${identityColumns} FROM auth_identity
           WHERE user_id = ?1 AND provider = ?2`,
        )
        .bind(userId, provider)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapIdentity(row) : null;
    },

    async listIdentitiesByUser(userId: string): Promise<IdentityRow[]> {
      const result = await db
        .prepare(
          `SELECT ${identityColumns} FROM auth_identity
           WHERE user_id = ?1
           ORDER BY created_at ASC`,
        )
        .bind(userId)
        .all<Record<string, unknown>>();

      return result.results.map(mapIdentity);
    },

    async createIdentity(input: CreateIdentityInput): Promise<IdentityRow> {
      await db
        .prepare(
          `INSERT INTO auth_identity
             (id, user_id, provider, provider_user_id, email, email_verified, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`,
        )
        .bind(
          input.id,
          input.userId,
          input.provider,
          input.providerUserId,
          input.email,
          input.emailVerified ? 1 : 0,
          input.now,
          input.now,
        )
        .run();
      return {
        id: input.id,
        userId: input.userId,
        provider: input.provider,
        providerUserId: input.providerUserId,
        email: input.email,
        emailVerified: input.emailVerified,
        createdAt: input.now,
        updatedAt: input.now,
      };
    },

    async createSession(input: CreateSessionInput): Promise<SessionRow> {
      await db
        .prepare(
          `INSERT INTO auth_session
             (id, user_id, token_hash, expires_at, revoked_at, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, NULL, ?5, ?6)`,
        )
        .bind(
          input.id,
          input.userId,
          input.tokenHash,
          input.expiresAt,
          input.now,
          input.now,
        )
        .run();
      return {
        id: input.id,
        userId: input.userId,
        expiresAt: input.expiresAt,
        revokedAt: null,
        createdAt: input.now,
        updatedAt: input.now,
      };
    },

    async findSessionByTokenHash(
      tokenHash: string,
    ): Promise<SessionRow | null> {
      const result = await db
        .prepare(
          `SELECT ${sessionColumns} FROM auth_session WHERE token_hash = ?1`,
        )
        .bind(tokenHash)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapSession(row) : null;
    },

    async revokeSession(id: string, now: string): Promise<void> {
      await db
        .prepare(
          `UPDATE auth_session SET revoked_at = ?2, updated_at = ?2 WHERE id = ?1`,
        )
        .bind(id, now)
        .run();
    },

    async createOtpChallenge(
      input: CreateOtpChallengeInput,
    ): Promise<OtpChallengeRow> {
      await db
        .prepare(
          `INSERT INTO auth_otp_challenge
             (id, email, code_hash, expires_at, attempts, consumed_at, created_at)
           VALUES (?1, ?2, ?3, ?4, 0, NULL, ?5)`,
        )
        .bind(input.id, input.email, input.codeHash, input.expiresAt, input.now)
        .run();
      return {
        id: input.id,
        email: input.email,
        codeHash: input.codeHash,
        expiresAt: input.expiresAt,
        attempts: 0,
        consumedAt: null,
        createdAt: input.now,
      };
    },

    async findLatestOtpChallenge(
      email: string,
    ): Promise<OtpChallengeRow | null> {
      const result = await db
        .prepare(
          `SELECT ${otpColumns} FROM auth_otp_challenge
           WHERE email = ?1 AND consumed_at IS NULL
           ORDER BY created_at DESC
           LIMIT 1`,
        )
        .bind(email)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapOtpChallenge(row) : null;
    },

    async incrementOtpAttempts(id: string, maxAttempts: number): Promise<number> {
      // The increment is conditional so that concurrent verifications can
      // never push the counter past the cap the service enforces.
      const result = await db
        .prepare(
          `UPDATE auth_otp_challenge SET attempts = attempts + 1
           WHERE id = ?1 AND attempts < ?2
           RETURNING attempts`,
        )
        .bind(id, maxAttempts)
        .all<{ attempts: number }>();
      const row = firstRow(result);
      return row ? Number(row.attempts) : 0;
    },

    async consumeOtpChallenge(id: string, now: string): Promise<boolean> {
      const result = await db
        .prepare(
          `UPDATE auth_otp_challenge SET consumed_at = ?2
           WHERE id = ?1 AND consumed_at IS NULL`,
        )
        .bind(id, now)
        .run();
      return (result.meta?.changes ?? 0) > 0;
    },

    async createOAuthState(input: CreateOAuthStateInput): Promise<void> {
      await db
        .prepare(
          `INSERT INTO auth_oauth_state
             (id, state_hash, provider, client, redirect_uri, post_auth_redirect, expires_at, consumed_at, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, NULL, ?8)`,
        )
        .bind(
          input.id,
          input.stateHash,
          input.provider,
          input.client,
          input.redirectUri,
          input.postAuthRedirect,
          input.expiresAt,
          input.now,
        )
        .run();
    },

    async findOAuthStateByHash(
      stateHash: string,
    ): Promise<OAuthStateRow | null> {
      const result = await db
        .prepare(
          `SELECT ${oauthStateColumns} FROM auth_oauth_state WHERE state_hash = ?1`,
        )
        .bind(stateHash)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapOAuthState(row) : null;
    },

    async consumeOAuthState(id: string, now: string): Promise<boolean> {
      const result = await db
        .prepare(
          `UPDATE auth_oauth_state SET consumed_at = ?2
           WHERE id = ?1 AND consumed_at IS NULL AND expires_at > ?2`,
        )
        .bind(id, now)
        .run();
      const changes = result.meta?.changes ?? 0;
      return changes > 0;
    },

    async createExchangeCode(input: CreateExchangeCodeInput): Promise<void> {
      await db
        .prepare(
          `INSERT INTO auth_exchange_code
             (id, code_hash, session_id, user_id, redirect_uri, expires_at, consumed_at, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, NULL, ?7)`,
        )
        .bind(
          input.id,
          input.codeHash,
          input.sessionId,
          input.userId,
          input.redirectUri,
          input.expiresAt,
          input.now,
        )
        .run();
    },

    async findExchangeCodeByHash(
      codeHash: string,
    ): Promise<ExchangeCodeRow | null> {
      const result = await db
        .prepare(
          `SELECT ${exchangeCodeColumns} FROM auth_exchange_code WHERE code_hash = ?1`,
        )
        .bind(codeHash)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapExchangeCode(row) : null;
    },

    async consumeExchangeCode(id: string, now: string): Promise<boolean> {
      const result = await db
        .prepare(
          `UPDATE auth_exchange_code SET consumed_at = ?2
           WHERE id = ?1 AND consumed_at IS NULL AND expires_at > ?2`,
        )
        .bind(id, now)
        .run();
      const changes = result.meta?.changes ?? 0;
      return changes > 0;
    },
  };
}
