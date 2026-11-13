import type { RateLimitRepository } from "../types";

/**
 * Create the D1 backed rate limit repository.
 *
 * Buckets are keyed by an already hashed identifier so raw emails and IP
 * addresses never reach the database.
 */
export function createD1RateLimitRepository(
  db: D1Database,
): RateLimitRepository {
  return {
    async consume(bucket, key, limit, windowMs, now) {
      const bucketKey = `${bucket}:${key}`;
      const windowStart = now - windowMs;

      const existing = await db
        .prepare(
          `SELECT count, last_request_at FROM auth_rate_limit WHERE key = ?1`,
        )
        .bind(bucketKey)
        .all<{ count: number; last_request_at: number }>();
      const row = existing.results?.[0];

      if (!row || Number(row.last_request_at) < windowStart) {
        await db
          .prepare(
            `INSERT INTO auth_rate_limit (key, count, last_request_at) VALUES (?1, 1, ?2)
             ON CONFLICT(key) DO UPDATE SET count = 1, last_request_at = excluded.last_request_at`,
          )
          .bind(bucketKey, now)
          .run();
        return { allowed: true, remaining: Math.max(0, limit - 1) };
      }

      const count = Number(row.count);
      if (count >= limit) {
        return { allowed: false, remaining: 0 };
      }

      await db
        .prepare(
          `UPDATE auth_rate_limit SET count = count + 1, last_request_at = ?2 WHERE key = ?1`,
        )
        .bind(bucketKey, now)
        .run();

      return { allowed: true, remaining: Math.max(0, limit - count - 1) };
    },
  };
}
