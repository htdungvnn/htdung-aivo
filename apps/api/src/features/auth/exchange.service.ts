import type { AuthRepository } from "../../db/types";
import type { AuthConfig } from "./auth.config";
import { authErrors } from "./auth.errors";
import { generateToken, hashToken } from "./crypto";

export type ExchangeServiceContext = {
  config: AuthConfig;
  repository: AuthRepository;
  now: () => Date;
};

export type ExchangeCode = {
  code: string;
  expiresAt: string;
};

export type RedeemedSession = {
  token: string;
  sessionId: string;
  userId: string;
  expiresAt: string;
};

/**
 * One-time exchange codes.
 *
 * A mobile client receives the session through a deep link. The deep link only
 * carries a single use code, never a session token, and the code can be
 * exchanged exactly once.
 */
export class ExchangeService {
  constructor(private readonly ctx: ExchangeServiceContext) {}

  /**
   * Create an exchange code for an existing session.
   */
  async create(
    sessionId: string,
    userId: string,
    redirectUri: string,
  ): Promise<ExchangeCode> {
    const now = this.ctx.now();
    const code = generateToken();
    const expiresAt = new Date(
      now.getTime() + this.ctx.config.exchangeCodeTtlSeconds * 1000,
    ).toISOString();

    await this.ctx.repository.createExchangeCode({
      id: generateToken(16),
      codeHash: await hashToken(this.ctx.config.sessionSecret, code),
      sessionId,
      userId,
      redirectUri,
      expiresAt,
      now: now.toISOString(),
    });

    return { code, expiresAt };
  }

  /**
   * Redeem an exchange code and return a session token.
   *
   * @throws AuthError `SESSION_INVALID` when the code is unknown, expired or
   * already used.
   */
  async redeem(code: string): Promise<RedeemedSession> {
    const now = this.ctx.now();
    const codeHash = await hashToken(this.ctx.config.sessionSecret, code);
    const row = await this.ctx.repository.findExchangeCodeByHash(codeHash);

    if (!row) {
      throw authErrors.sessionInvalid("The sign-in link is no longer valid.");
    }
    if (row.consumedAt) {
      throw authErrors.sessionInvalid("The sign-in link is no longer valid.");
    }
    if (new Date(row.expiresAt).getTime() <= now.getTime()) {
      throw authErrors.sessionInvalid("The sign-in link is no longer valid.");
    }

    const consumed = await this.ctx.repository.consumeExchangeCode(
      row.id,
      now.toISOString(),
    );
    if (!consumed) {
      throw authErrors.sessionInvalid("The sign-in link is no longer valid.");
    }

    const token = generateToken();
    const tokenHash = await hashToken(this.ctx.config.sessionSecret, token);
    const expiresAt = new Date(
      now.getTime() + this.ctx.config.sessionTtlMinutes * 60_000,
    ).toISOString();

    const session = await this.ctx.repository.createSession({
      id: generateToken(16),
      userId: row.userId,
      tokenHash,
      expiresAt,
      now: now.toISOString(),
    });

    return { token, sessionId: session.id, userId: row.userId, expiresAt };
  }
}
