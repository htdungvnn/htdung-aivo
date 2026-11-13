import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  AuthApiError,
  buildOAuthStartUrl,
  exchangeCode,
  getSession,
  logout,
  requestOtp,
  verifyOtp,
} from "./api";

const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("auth api client", () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn() as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("requests an OTP without revealing whether the account exists", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ success: true }),
    );

    await expect(requestOtp("user@example.com")).resolves.toBeUndefined();

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/auth/email/otp/request");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ email: "user@example.com" });
  });

  it("declares the mobile client so the API returns the session token", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        user: { id: "user_1" },
        isNewUser: true,
        session: { id: "session_1", expiresAt: "2026-11-18T00:00:00.000Z" },
        token: "session-token",
      }),
    );

    const result = await verifyOtp("user@example.com", "123456");

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(JSON.parse(init.body)).toEqual({
      email: "user@example.com",
      code: "123456",
      client: "mobile",
    });
    expect(result.token).toBe("session-token");
    expect(result.isNewUser).toBe(true);
  });

  it("maps a public error code from the API", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        {
          error: { code: "RATE_LIMITED", message: "Too many codes requested." },
        },
        429,
      ),
    );

    await expect(requestOtp("user@example.com")).rejects.toMatchObject({
      name: "AuthApiError",
      code: "RATE_LIMITED",
      message: "Too many codes requested.",
    });
  });

  it("never leaks an internal error to the caller", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response("<html>SQLITE_ERROR: no such table</html>", {
        status: 500,
        headers: { "content-type": "text/html" },
      }),
    );

    const error = await requestOtp("user@example.com").catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(AuthApiError);
    expect((error as AuthApiError).code).toBe("AUTH_INTERNAL_ERROR");
    expect((error as AuthApiError).message).not.toContain("SQLITE");
  });

  it("builds an OAuth start URL that targets the approved mobile redirect", () => {
    const url = new URL(buildOAuthStartUrl("google"));

    expect(url.pathname).toBe("/auth/oauth/google");
    expect(url.searchParams.get("client")).toBe("mobile");
    expect(url.searchParams.get("redirect")).toBe("aivo://auth/callback");
  });

  it("sends the session token as a bearer credential", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        user: { id: "user_1", email: "user@example.com" },
        session: { id: "session_1", expiresAt: "2026-11-18T00:00:00.000Z" },
      }),
    );

    const session = await getSession("session-token");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/auth/session");
    expect(init.headers.authorization).toBe("Bearer session-token");
    expect(session.user.email).toBe("user@example.com");
  });

  it("rejects an invalid session so the app can sign the user out", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: "SESSION_INVALID",
            message: "Your session is no longer valid.",
          },
        },
        401,
      ),
    );

    await expect(getSession("expired-token")).rejects.toMatchObject({
      code: "SESSION_INVALID",
    });
  });

  it("revokes the session on logout", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    await expect(logout("session-token")).resolves.toBeUndefined();

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/auth/logout");
    expect(init.method).toBe("POST");
    expect(init.headers.authorization).toBe("Bearer session-token");
  });

  it("exchanges a one-time code for a session token", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        token: "session-token",
        expiresAt: "2026-11-18T00:00:00.000Z",
      }),
    );

    const result = await exchangeCode("one-time-code");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/auth/session/exchange");
    expect(JSON.parse(init.body)).toEqual({ code: "one-time-code" });
    expect(result.token).toBe("session-token");
  });

  it("rejects a code that was already redeemed", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: "SESSION_INVALID",
            message: "The sign-in link is no longer valid.",
          },
        },
        401,
      ),
    );

    await expect(exchangeCode("one-time-code")).rejects.toMatchObject({
      code: "SESSION_INVALID",
    });
  });
});
