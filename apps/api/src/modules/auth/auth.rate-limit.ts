/**
 * Fixed-window rate limiting backed by KV.
 *
 * KV is eventually consistent, so this is a best-effort guard that stops
 * casual abuse rather than acting as a strict quota. A counter that is
 * written with a TTL is enough to slow down an attacker without adding a
 * dedicated rate-limiting product.
 */

import type { RateLimiter } from "./auth.otp";

export const createKvRateLimiter = (kv: KVNamespace): RateLimiter => ({
  consume: async (key, limit, windowSeconds) => {
    const counterKey = `ratelimit:${key}`;
    const current = Number.parseInt((await kv.get(counterKey)) ?? "0", 10);

    if (Number.isFinite(current) && current >= limit) {
      return false;
    }

    await kv.put(counterKey, String(current + 1), {
      expirationTtl: windowSeconds,
    });

    return true;
  },
});
