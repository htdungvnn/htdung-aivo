import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("bindings", () => {
  it("exposes the D1 database", () => {
    expect(env.DB).toBeDefined();
  });

  it("exposes the KV namespace", () => {
    expect(env.AUTH_OTP).toBeDefined();
  });
});
