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
  RateLimitRepository,
  SessionRow,
  UserRow,
} from "../../src/db/types";
import type { EmailService } from "../../src/features/auth/email.service";

/**
 * An in-memory authentication repository.
 *
 * The repository contract is the only boundary the domain depends on, so the
 * whole authentication flow can be tested without a database.
 */
export function createMemoryAuthRepository(): AuthRepository {
  const users = new Map<string, UserRow>();
  const identities = new Map<string, IdentityRow>();
  const sessions = new Map<string, SessionRow>();
  const otpChallenges = new Map<string, OtpChallengeRow>();
  const oauthStates = new Map<string, OAuthStateRow>();
  const exchangeCodes = new Map<string, ExchangeCodeRow>();

  const identityKey = (provider: string, providerUserId: string) =>
    `${provider}:${providerUserId}`;

  return {
    async findUserById(id) {
      return users.get(id) ?? null;
    },
    async findUserByEmail(email) {
      for (const user of users.values()) {
        if (user.email === email) {
          return user;
        }
      }
      return null;
    },
    async createUser(input: CreateUserInput) {
      const row: UserRow = {
        id: input.id,
        email: input.email,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        createdAt: input.now,
        updatedAt: input.now,
      };
      users.set(row.id, row);
      return row;
    },

    async findIdentity(provider, providerUserId) {
      return identities.get(identityKey(provider, providerUserId)) ?? null;
    },
    async findIdentityByUserAndProvider(userId, provider) {
      for (const identity of identities.values()) {
        if (identity.userId === userId && identity.provider === provider) {
          return identity;
        }
      }
      return null;
    },
    async createIdentity(input: CreateIdentityInput) {
      const row: IdentityRow = {
        id: input.id,
        userId: input.userId,
        provider: input.provider,
        providerUserId: input.providerUserId,
        email: input.email,
        emailVerified: input.emailVerified,
        createdAt: input.now,
        updatedAt: input.now,
      };
      identities.set(identityKey(input.provider, input.providerUserId), row);
      return row;
    },

    async createSession(input: CreateSessionInput) {
      const row: SessionRow = {
        id: input.id,
        userId: input.userId,
        expiresAt: input.expiresAt,
        revokedAt: null,
        createdAt: input.now,
        updatedAt: input.now,
      };
      sessions.set(input.tokenHash, row);
      return row;
    },
    async findSessionByTokenHash(tokenHash) {
      return sessions.get(tokenHash) ?? null;
    },
    async revokeSession(id, now) {
      for (const [key, session] of sessions.entries()) {
        if (session.id === id) {
          sessions.set(key, { ...session, revokedAt: now, updatedAt: now });
        }
      }
    },

    async createOtpChallenge(input: CreateOtpChallengeInput) {
      const row: OtpChallengeRow = {
        id: input.id,
        email: input.email,
        codeHash: input.codeHash,
        expiresAt: input.expiresAt,
        attempts: 0,
        consumedAt: null,
        createdAt: input.now,
      };
      otpChallenges.set(row.id, row);
      return row;
    },
    async findLatestOtpChallenge(email) {
      const candidates = [...otpChallenges.values()]
        .filter((challenge) => challenge.email === email && challenge.consumedAt === null)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return candidates[0] ?? null;
    },
    async incrementOtpAttempts(id) {
      const challenge = otpChallenges.get(id);
      if (!challenge) {
        return 0;
      }
      const next = { ...challenge, attempts: challenge.attempts + 1 };
      otpChallenges.set(id, next);
      return next.attempts;
    },
    async consumeOtpChallenge(id, now) {
      const challenge = otpChallenges.get(id);
      if (challenge && challenge.consumedAt === null) {
        otpChallenges.set(id, { ...challenge, consumedAt: now });
      }
    },

    async createOAuthState(input: CreateOAuthStateInput) {
      const row: OAuthStateRow = {
        id: input.id,
        provider: input.provider,
        client: input.client,
        redirectUri: input.redirectUri,
        postAuthRedirect: input.postAuthRedirect,
        expiresAt: input.expiresAt,
        consumedAt: null,
        createdAt: input.now,
      };
      oauthStates.set(input.stateHash, row);
    },
    async findOAuthStateByHash(stateHash) {
      return oauthStates.get(stateHash) ?? null;
    },
    async consumeOAuthState(id, now) {
      const entry = [...oauthStates.entries()].find(([, state]) => state.id === id);
      if (!entry) {
        return false;
      }
      const [key, state] = entry;
      if (state.consumedAt !== null) {
        return false;
      }
      if (new Date(state.expiresAt).getTime() <= new Date(now).getTime()) {
        return false;
      }
      oauthStates.set(key, { ...state, consumedAt: now });
      return true;
    },

    async createExchangeCode(input: CreateExchangeCodeInput) {
      const row: ExchangeCodeRow = {
        id: input.id,
        sessionId: input.sessionId,
        userId: input.userId,
        redirectUri: input.redirectUri,
        expiresAt: input.expiresAt,
        consumedAt: null,
        createdAt: input.now,
      };
      exchangeCodes.set(input.codeHash, row);
    },
    async findExchangeCodeByHash(codeHash) {
      return exchangeCodes.get(codeHash) ?? null;
    },
    async consumeExchangeCode(id, now) {
      const entry = [...exchangeCodes.entries()].find(([, code]) => code.id === id);
      if (!entry) {
        return false;
      }
      const [key, code] = entry;
      if (code.consumedAt !== null) {
        return false;
      }
      if (new Date(code.expiresAt).getTime() <= new Date(now).getTime()) {
        return false;
      }
      exchangeCodes.set(key, { ...code, consumedAt: now });
      return true;
    },
  };
}

/** An in-memory rate limit repository. */
export function createMemoryRateLimitRepository(): RateLimitRepository {
  const buckets = new Map<string, { count: number; lastRequestAt: number }>();

  return {
    async consume(bucket, key, limit, windowMs, now) {
      const bucketKey = `${bucket}:${key}`;
      const existing = buckets.get(bucketKey);
      if (!existing || existing.lastRequestAt < now - windowMs) {
        buckets.set(bucketKey, { count: 1, lastRequestAt: now });
        return { allowed: true, remaining: Math.max(0, limit - 1) };
      }
      if (existing.count >= limit) {
        return { allowed: false, remaining: 0 };
      }
      buckets.set(bucketKey, { count: existing.count + 1, lastRequestAt: now });
      return { allowed: true, remaining: Math.max(0, limit - existing.count - 1) };
    },
  };
}

/** An email service that records the delivered codes instead of sending them. */
export function createRecordingEmailService(): EmailService & {
  sent: Array<{ email: string; code: string; expiresInMinutes: number }>;
} {
  const sent: Array<{ email: string; code: string; expiresInMinutes: number }> = [];
  return {
    sent,
    async sendOtp(input) {
      sent.push(input);
    },
  };
}

/** A controllable clock. */
export function createClock(start: Date) {
  let current = start;
  return {
    now: () => new Date(current),
    advance(ms: number) {
      current = new Date(current.getTime() + ms);
    },
    set(date: Date) {
      current = date;
    },
  };
}
