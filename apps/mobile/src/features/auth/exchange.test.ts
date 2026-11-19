import { describe, expect, it, vi } from "vitest";

import {
  createExchangeRunner,
  parseExchangeCode,
  stateAfterFailedExchange,
} from "./exchange";

describe("stateAfterFailedExchange", () => {
  it("keeps a signed-in user signed in when an old link fails", () => {
    // The code was refused before any new token was stored: the session of
    // the user is untouched and still valid.
    expect(
      stateAfterFailedExchange({ tokenBefore: "session-1", tokenAfter: "session-1" }),
    ).toBe("authenticated");
  });

  it("signs out a visitor who had no session", () => {
    expect(
      stateAfterFailedExchange({ tokenBefore: null, tokenAfter: null }),
    ).toBe("unauthenticated");
  });

  it("signs out when the new token was stored but could not be validated", () => {
    expect(
      stateAfterFailedExchange({ tokenBefore: "session-1", tokenAfter: "session-2" }),
    ).toBe("unauthenticated");
  });
});

describe("parseExchangeCode", () => {
  it("reads the code from the mobile deep link", () => {
    expect(parseExchangeCode("aivo://auth/callback?code=abc123")).toBe(
      "abc123",
    );
  });

  it("reads the code when other query parameters come first", () => {
    expect(
      parseExchangeCode("aivo://auth/callback?isNewUser=true&code=abc123"),
    ).toBe("abc123");
  });

  it("decodes a percent-encoded code", () => {
    expect(parseExchangeCode("aivo://auth/callback?code=a%2Bb")).toBe("a+b");
  });

  it("returns null when the URL carries no code", () => {
    expect(parseExchangeCode("aivo://auth/callback")).toBeNull();
    expect(
      parseExchangeCode("aivo://auth/callback?error=access_denied"),
    ).toBeNull();
  });
});

describe("createExchangeRunner", () => {
  it("redeems a code only once for concurrent callers", async () => {
    const redeem = vi
      .fn()
      .mockResolvedValue({
        token: "token-1",
        expiresAt: "2026-11-18T00:00:00.000Z",
      });
    const runner = createExchangeRunner(redeem);

    const [first, second] = await Promise.all([
      runner("code-1"),
      runner("code-1"),
    ]);

    expect(redeem).toHaveBeenCalledTimes(1);
    expect(first).toEqual(second);
    expect(first.token).toBe("token-1");
  });

  it("resolves later calls with the cached result", async () => {
    const redeem = vi
      .fn()
      .mockResolvedValue({
        token: "token-1",
        expiresAt: "2026-11-18T00:00:00.000Z",
      });
    const runner = createExchangeRunner(redeem);

    const first = await runner("code-1");
    const second = await runner("code-1");

    expect(redeem).toHaveBeenCalledTimes(1);
    expect(second).toEqual(first);
  });

  it("does not cache a failed redemption", async () => {
    const redeem = vi
      .fn()
      .mockRejectedValueOnce(new Error("The sign-in link is no longer valid."))
      .mockResolvedValueOnce({
        token: "token-2",
        expiresAt: "2026-11-18T00:00:00.000Z",
      });
    const runner = createExchangeRunner(redeem);

    await expect(runner("code-1")).rejects.toThrow(
      "The sign-in link is no longer valid.",
    );
    await expect(runner("code-1")).resolves.toEqual({
      token: "token-2",
      expiresAt: "2026-11-18T00:00:00.000Z",
    });
    expect(redeem).toHaveBeenCalledTimes(2);
  });

  it("redeems different codes independently", async () => {
    const redeem = vi.fn().mockImplementation(async (code: string) => ({
      token: `token-${code}`,
      expiresAt: "2026-11-18T00:00:00.000Z",
    }));
    const runner = createExchangeRunner(redeem);

    const [first, second] = await Promise.all([
      runner("code-1"),
      runner("code-2"),
    ]);

    expect(redeem).toHaveBeenCalledTimes(2);
    expect(first.token).toBe("token-code-1");
    expect(second.token).toBe("token-code-2");
  });
});
