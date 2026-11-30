import { env } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createKvRateLimiter } from "../src/modules/auth/auth.rate-limit";
import { createAuthService } from "../src/modules/auth/auth.service";
import { applyMigrations, resetDatabase, resetKv } from "./helpers";

describe("rate limiting", () => {
  beforeAll(async () => {
    await applyMigrations();
  });

  beforeEach(async () => {
    await resetDatabase();
    await resetKv();
  });

  it("blocks the calls that exceed the limit", async () => {
    const limiter = createKvRateLimiter(env.AUTH_OTP);
    const results: boolean[] = [];

    // The calls are sequential on purpose: the limiter reads the counter
    // before it writes it, so concurrent calls would race.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      results.push(await limiter.consume("key", 3, 60));
    }

    expect(results.filter(Boolean)).toHaveLength(3);
    expect(results.filter((allowed) => !allowed)).toHaveLength(2);
  });

  it("counts each key separately", async () => {
    const limiter = createKvRateLimiter(env.AUTH_OTP);

    await limiter.consume("key-a", 1, 60);

    await expect(limiter.consume("key-a", 1, 60)).resolves.toBe(false);
    await expect(limiter.consume("key-b", 1, 60)).resolves.toBe(true);
  });

  it("rejects the OTP request once the address is flooded", async () => {
    const service = createAuthService({
      db: env.DB,
      kv: env.AUTH_OTP,
      secret: "secret",
      rateLimiter: createKvRateLimiter(env.AUTH_OTP),
    });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(
        service.requestOtp("user@example.com", "1.2.3.4"),
      ).resolves.toBeUndefined();
    }

    await expect(
      service.requestOtp("user@example.com", "1.2.3.4"),
    ).rejects.toMatchObject({ reason: "rate_limited" });
  });

  it("keeps the rate limit scoped to the address", async () => {
    const service = createAuthService({
      db: env.DB,
      kv: env.AUTH_OTP,
      secret: "secret",
      rateLimiter: createKvRateLimiter(env.AUTH_OTP),
    });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await service.requestOtp("user@example.com", "1.2.3.4");
    }

    await expect(
      service.requestOtp("other@example.com", "1.2.3.4"),
    ).resolves.toBeUndefined();
  });
});
