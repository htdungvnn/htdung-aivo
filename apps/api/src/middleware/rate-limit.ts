import type { RateLimitRepository } from "../db/types";
import { hashToken } from "../features/auth/crypto";

/** A single rate limit rule. */
export type RateLimitRule = {
  /** The bucket name, used to namespace the limit. */
  bucket: string;
  /** The maximum number of requests allowed inside the window. */
  limit: number;
  /** The window length in milliseconds. */
  windowMs: number;
};

export type RateLimitContext = {
  repository: RateLimitRepository;
  /** The secret used to hash rate limit keys. */
  secret: string;
  now: () => Date;
};

/**
 * Consume one unit from a rate limit bucket.
 *
 * The key is hashed so that raw email addresses and IP addresses are never
 * persisted.
 */
export async function consumeRateLimit(
  ctx: RateLimitContext,
  rule: RateLimitRule,
  key: string,
): Promise<{ allowed: boolean; remaining: number }> {
  const hashedKey = await hashToken(ctx.secret, `${rule.bucket}:${key}`);
  return ctx.repository.consume(
    rule.bucket,
    hashedKey,
    rule.limit,
    rule.windowMs,
    ctx.now().getTime(),
  );
}
