import { describe, expect, it } from "vitest";

import {
  createTokenService,
  extractBearerToken,
  TokenError,
} from "../src/modules/auth/auth.token";

const SECRET = "unit-test-secret";

describe("access tokens", () => {
  it("issues a token with the expected claims", async () => {
    const tokens = createTokenService(SECRET);

    const token = await tokens.issueAccessToken("user-1");
    const claims = await tokens.verifyAccessToken(token);

    expect(claims.sub).toBe("user-1");
    expect(claims.exp).toBeGreaterThan(claims.iat);
  });

  it("rejects a token signed with another secret", async () => {
    const issuer = createTokenService(SECRET);
    const other = createTokenService("a-different-secret");

    const token = await issuer.issueAccessToken("user-1");

    await expect(other.verifyAccessToken(token)).rejects.toBeInstanceOf(
      TokenError,
    );
  });

  it("rejects a malformed token", async () => {
    const tokens = createTokenService(SECRET);

    await expect(tokens.verifyAccessToken("not-a-token")).rejects.toBeInstanceOf(
      TokenError,
    );
  });

  it("rejects a token whose payload was tampered with", async () => {
    const tokens = createTokenService(SECRET);

    const token = await tokens.issueAccessToken("user-1");
    const [header, , signature] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ sub: "attacker", iat: 1, exp: 9999999999 }),
    ).toString("base64url");

    await expect(
      tokens.verifyAccessToken(`${header}.${forged}.${signature}`),
    ).rejects.toBeInstanceOf(TokenError);
  });

  it("rejects an expired token", async () => {
    const tokens = createTokenService(SECRET);
    const token = await tokens.issueAccessToken("user-1");

    const expired = [
      Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString(
        "base64url",
      ),
      Buffer.from(
        JSON.stringify({
          sub: "user-1",
          iat: Math.floor(Date.now() / 1000) - 7200,
          exp: Math.floor(Date.now() / 1000) - 3600,
        }),
      ).toString("base64url"),
      token.split(".")[2],
    ].join(".");

    await expect(tokens.verifyAccessToken(expired)).rejects.toMatchObject({
      reason: "expired",
    });
  });

  it("reports an invalid signature distinctly from an expired token", async () => {
    const issuer = createTokenService(SECRET);
    const other = createTokenService("another-secret");

    const token = await issuer.issueAccessToken("user-1");

    await expect(other.verifyAccessToken(token)).rejects.toMatchObject({
      reason: "invalid_signature",
    });
  });
});

describe("bearer token extraction", () => {
  it("reads the token from the header", () => {
    expect(extractBearerToken("Bearer abc123")).toBe("abc123");
  });

  it("accepts a lowercase scheme", () => {
    expect(extractBearerToken("bearer abc123")).toBe("abc123");
  });

  it("ignores a missing header", () => {
    expect(extractBearerToken(undefined)).toBeNull();
    expect(extractBearerToken(null)).toBeNull();
  });

  it("ignores another scheme", () => {
    expect(extractBearerToken("Basic abc123")).toBeNull();
  });

  it("ignores an empty token", () => {
    expect(extractBearerToken("Bearer ")).toBeNull();
    expect(extractBearerToken("Bearer")).toBeNull();
  });
});
