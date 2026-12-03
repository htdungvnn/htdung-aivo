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

      // The check and the increment happen in one atomic statement. A
      // read-then-write limiter would let concurrent requests all read the
      // same count and pass a limit they should have hit.
      const result = await db
        .prepare(
          `INSERT INTO auth_rate_limit (key, count, last_request_at)
           VALUES (?1, 1, ?2)
           ON CONFLICT(key) DO UPDATE SET
             count = CASE
               WHEN last_request_at < ?3 THEN 1
               ELSE count + 1
             END,
             last_request_at = ?2
           WHERE last_request_at < ?3 OR count < ?4
           RETURNING count`,
        )
        .bind(bucketKey, now, windowStart, limit)
        .all<{ count: number }>();
      const row = result.results?.[0];

      if (!row) {
        return { allowed: false, remaining: 0 };
      }

      const count = Number(row.count);
      return { allowed: true, remaining: Math.max(0, limit - count) };
    },
  };
}
