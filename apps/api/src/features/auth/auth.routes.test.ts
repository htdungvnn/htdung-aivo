import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryRateLimitRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "./auth.routes";

function createApp() {
  const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
  const repository = createMemoryAuthRepository();
  const rateLimitRepository = createMemoryRateLimitRepository();
  const emailService = createRecordingEmailService();
  const config = createTestConfig();

  const app = createAuthRoutes({
    config,
    repository,
    rateLimitRepository,
    emailService,
    providers: {},
    now: clock.now,
    allowedOrigins: config.webAllowedRedirects,
  });

  return { app, clock, repository, emailService, config };
}

async function json(response: Response) {
  return (await response.json()) as Record<string, unknown>;
}

describe("POST /auth/email/otp/request", () => {
  it("returns a generic success response", async () => {
    const { app } = createApp();

    const response = await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com" }),
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toEqual({ success: true });
  });

  it("returns the same generic response for an unknown account", async () => {
    const { app } = createApp();

    const response = await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "nobody@example.com" }),
    });

    expect(await json(response)).toEqual({ success: true });
  });

  it("rejects an invalid email", async () => {
    const { app } = createApp();

    const response = await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "not-an-email" }),
    });

    expect(response.status).toBe(400);
    expect((await json(response)).error).toMatchObject({
      code: "INVALID_REQUEST",
    });
  });

  it("rate limits repeated requests for the same email", async () => {
    const { app } = createApp();

    const send = () =>
      app.request("/email/otp/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "hello@example.com" }),
      });

    await send();
    await send();
    await send();
    await send();
    const fifth = await send();

    expect(fifth.status).toBe(429);
    expect((await json(fifth)).error).toMatchObject({ code: "RATE_LIMITED" });
  });
});

describe("POST /auth/email/otp/verify", () => {
  it("creates a user, a session and sets a session cookie", async () => {
    const { app, emailService } = createApp();

    await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com" }),
    });
    const code = emailService.sent[0]!.code;

    const response = await app.request("/email/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com", code }),
    });

    expect(response.status).toBe(200);
    const body = await json(response);
    expect(body.isNewUser).toBe(true);
    expect((body.user as { email: string }).email).toBe("hello@example.com");

    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("aivo_session=");
  });

  it("rejects an invalid code", async () => {
    const { app, emailService } = createApp();

    await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com" }),
    });
    void emailService;

    const response = await app.request("/email/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com", code: "000000" }),
    });

    expect(response.status).toBe(400);
    expect((await json(response)).error).toMatchObject({ code: "OTP_INVALID" });
  });

  it("rejects a code that is not 6 digits", async () => {
    const { app } = createApp();

    const response = await app.request("/email/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com", code: "12345" }),
    });

    expect(response.status).toBe(400);
    expect((await json(response)).error).toMatchObject({
      code: "INVALID_REQUEST",
    });
  });

  it("rejects a reused code", async () => {
    const { app, emailService } = createApp();

    await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com" }),
    });
    const code = emailService.sent[0]!.code;

    await app.request("/email/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com", code }),
    });
    const second = await app.request("/email/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com", code }),
    });

    expect(second.status).toBe(400);
    expect((await json(second)).error).toMatchObject({ code: "OTP_INVALID" });
  });

  it("does not return the session token for a web client", async () => {
    const { app, emailService } = createApp();

    await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com" }),
    });
    const code = emailService.sent[0]!.code;

    const response = await app.request("/email/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com", code, client: "web" }),
    });

    const body = await json(response);
    expect(body.token).toBeUndefined();
  });

  it("returns the session token for a mobile client", async () => {
    const { app, emailService } = createApp();

    await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com" }),
    });
    const code = emailService.sent[0]!.code;

    const response = await app.request("/email/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "hello@example.com",
        code,
        client: "mobile",
      }),
    });

    expect(response.status).toBe(200);
    const body = await json(response);
    expect(typeof body.token).toBe("string");
    expect((body.token as string).length).toBeGreaterThan(0);

    // The token must work as a bearer credential.
    const session = await app.request("/session", {
      headers: { authorization: `Bearer ${body.token as string}` },
    });
    expect(session.status).toBe(200);
  });
});

describe("GET /auth/session", () => {
  it("rejects a request without a credential", async () => {
    const { app } = createApp();

    const response = await app.request("/session");

    expect(response.status).toBe(401);
    expect((await json(response)).error).toMatchObject({
      code: "SESSION_INVALID",
    });
  });

  it("returns the current user for a valid bearer token", async () => {
    const { app, emailService } = createApp();

    await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com" }),
    });
    const code = emailService.sent[0]!.code;

    const verify = await app.request("/email/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com", code }),
    });
    const cookie = verify.headers.get("set-cookie") ?? "";
    const token = cookie.split("aivo_session=")[1]?.split(";")[0] ?? "";

    const response = await app.request("/session", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
    const body = await json(response);
    expect((body.user as { email: string }).email).toBe("hello@example.com");
  });

  it("rejects an unknown token", async () => {
    const { app } = createApp();

    const response = await app.request("/session", {
      headers: { authorization: "Bearer nope" },
    });

    expect(response.status).toBe(401);
    expect((await json(response)).error).toMatchObject({
      code: "SESSION_INVALID",
    });
  });
});

describe("GET /auth/identities", () => {
  it("rejects a request without a credential", async () => {
    const { app } = createApp();

    const response = await app.request("/identities");

    expect(response.status).toBe(401);
    expect((await json(response)).error).toMatchObject({
      code: "SESSION_INVALID",
    });
  });

  it("returns the sign-in methods linked to the account", async () => {
    const { app, emailService } = createApp();

    await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com" }),
    });
    const code = emailService.sent[0]!.code;

    const verify = await app.request("/email/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com", code }),
    });
    const cookie = verify.headers.get("set-cookie") ?? "";
    const token = cookie.split("aivo_session=")[1]?.split(";")[0] ?? "";

    const response = await app.request("/identities", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
    const body = await json(response);
    const identities = body.identities as {
      provider: string;
      email: string | null;
    }[];

    expect(identities).toHaveLength(1);
    expect(identities[0]?.provider).toBe("email");
    expect(identities[0]?.email).toBe("hello@example.com");
  });

  it("never returns the identifier of the provider", async () => {
    const { app, emailService } = createApp();

    await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com" }),
    });
    const code = emailService.sent[0]!.code;

    const verify = await app.request("/email/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com", code }),
    });
    const cookie = verify.headers.get("set-cookie") ?? "";
    const token = cookie.split("aivo_session=")[1]?.split(";")[0] ?? "";

    const response = await app.request("/identities", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(JSON.stringify(await json(response))).not.toContain("providerUserId");
  });
});

describe("POST /auth/logout", () => {
  it("revokes the session so it can no longer be used", async () => {
    const { app, emailService } = createApp();

    await app.request("/email/otp/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com" }),
    });
    const code = emailService.sent[0]!.code;

    const verify = await app.request("/email/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "hello@example.com", code }),
    });
    const cookie = verify.headers.get("set-cookie") ?? "";
    const token = cookie.split("aivo_session=")[1]?.split(";")[0] ?? "";

    const logout = await app.request("/logout", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(logout.status).toBe(204);

    const after = await app.request("/session", {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(after.status).toBe(401);
    expect((await json(after)).error).toMatchObject({
      code: "SESSION_INVALID",
    });
  });
});

describe("GET /auth/oauth/:provider/callback", () => {
  it("rejects a callback without a state", async () => {
    const { app } = createApp();

    const response = await app.request("/oauth/google/callback?code=abc");

    expect(response.status).toBe(400);
    expect((await json(response)).error).toMatchObject({
      code: "OAUTH_STATE_INVALID",
    });
  });
});

describe("GET /auth/oauth/:provider", () => {
  it("rejects an unsupported provider", async () => {
    const { app } = createApp();

    const response = await app.request("/oauth/apple");

    expect(response.status).toBe(400);
    expect((await json(response)).error).toMatchObject({
      code: "INVALID_REQUEST",
    });
  });

  it("rejects a provider that is not configured", async () => {
    const { app } = createApp();

    const response = await app.request("/oauth/google");

    expect(response.status).toBe(400);
    expect((await json(response)).error).toMatchObject({
      code: "INVALID_REQUEST",
    });
  });
});

describe("POST /auth/session/exchange", () => {
  it("rejects an unknown code", async () => {
    const { app } = createApp();

    const response = await app.request("/session/exchange", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: "unknown" }),
    });

    expect(response.status).toBe(401);
    expect((await json(response)).error).toMatchObject({
      code: "SESSION_INVALID",
    });
  });
});

describe("the mobile OAuth deep link flow", () => {
  /**
   * A provider that always returns the same verified identity.
   */
  const provider = {
    provider: "google" as const,
    buildAuthorizeUrl(state: string, redirectUri: string) {
      return `https://provider.test/authorize?state=${state}&redirect_uri=${encodeURIComponent(redirectUri)}`;
    },
    async exchangeCode() {
      return {
        providerUserId: "google-1",
        email: "hello@example.com",
        emailVerified: true,
        displayName: "Hello",
        avatarUrl: null,
      };
    },
  };

  function createMobileApp() {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const repository = createMemoryAuthRepository();
    const rateLimitRepository = createMemoryRateLimitRepository();
    const config = createTestConfig();

    const app = createAuthRoutes({
      config,
      repository,
      rateLimitRepository,
      emailService: createRecordingEmailService(),
      providers: { google: provider },
      now: clock.now,
      allowedOrigins: config.webAllowedRedirects,
    });

    return { app, clock, repository, config };
  }

  it("redirects to the mobile deep link with a single use code", async () => {
    const { app } = createMobileApp();

    const start = await app.request(
      "/oauth/google?client=mobile&redirect=aivo://auth/callback",
    );
    expect(start.status).toBe(302);

    const authorizeUrl = new URL(start.headers.get("location") ?? "");
    const state = authorizeUrl.searchParams.get("state") ?? "";

    const callback = await app.request(
      `/oauth/google/callback?state=${encodeURIComponent(state)}&code=auth-code`,
    );
    expect(callback.status).toBe(302);

    const location = callback.headers.get("location") ?? "";
    expect(location.startsWith("aivo://auth/callback")).toBe(true);

    const code = new URL(location).searchParams.get("code") ?? "";
    expect(code).toBeTruthy();
  });

  it("exchanges the deep link code for a session token exactly once", async () => {
    const { app } = createMobileApp();

    const start = await app.request(
      "/oauth/google?client=mobile&redirect=aivo://auth/callback",
    );
    const authorizeUrl = new URL(start.headers.get("location") ?? "");
    const state = authorizeUrl.searchParams.get("state") ?? "";

    const callback = await app.request(
      `/oauth/google/callback?state=${encodeURIComponent(state)}&code=auth-code`,
    );
    const location = callback.headers.get("location") ?? "";
    const code = new URL(location).searchParams.get("code") ?? "";

    const exchange = await app.request("/session/exchange", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code }),
    });
    expect(exchange.status).toBe(200);

    const body = await json(exchange);
    const token = body.token as string;
    expect(token).toBeTruthy();

    // The token authenticates the session.
    const session = await app.request("/session", {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(session.status).toBe(200);
    expect(((await json(session)).user as { email: string }).email).toBe(
      "hello@example.com",
    );

    // The code cannot be redeemed twice.
    const second = await app.request("/session/exchange", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code }),
    });
    expect(second.status).toBe(401);
    expect((await json(second)).error).toMatchObject({
      code: "SESSION_INVALID",
    });
  });

  it("rejects a mobile redirect that is not on the allowlist", async () => {
    const { app } = createMobileApp();

    const start = await app.request(
      "/oauth/google?client=mobile&redirect=https://evil.example.com",
    );
    expect(start.status).toBe(302);

    const authorizeUrl = new URL(start.headers.get("location") ?? "");
    const state = authorizeUrl.searchParams.get("state") ?? "";

    const callback = await app.request(
      `/oauth/google/callback?state=${encodeURIComponent(state)}&code=auth-code`,
    );

    // The callback must fall back to the allowlisted mobile deep link.
    expect(callback.headers.get("location") ?? "").toContain(
      "aivo://auth/callback",
    );
  });

  it("rejects an OAuth state that was already used", async () => {
    const { app } = createMobileApp();

    const start = await app.request(
      "/oauth/google?client=mobile&redirect=aivo://auth/callback",
    );
    const authorizeUrl = new URL(start.headers.get("location") ?? "");
    const state = authorizeUrl.searchParams.get("state") ?? "";

    await app.request(
      `/oauth/google/callback?state=${encodeURIComponent(state)}&code=auth-code`,
    );

    const second = await app.request(
      `/oauth/google/callback?state=${encodeURIComponent(state)}&code=auth-code`,
    );
    expect(second.status).toBe(400);
    expect((await json(second)).error).toMatchObject({
      code: "OAUTH_STATE_INVALID",
    });
  });
});

describe("the web OAuth redirect flow", () => {
  /**
   * A provider that always returns the same verified identity.
   */
  const provider = {
    provider: "google" as const,
    buildAuthorizeUrl(state: string, redirectUri: string) {
      return `https://provider.test/authorize?state=${state}&redirect_uri=${encodeURIComponent(redirectUri)}`;
    },
    async exchangeCode() {
      return {
        providerUserId: "google-1",
        email: "hello@example.com",
        emailVerified: true,
        displayName: "Hello",
        avatarUrl: null,
      };
    },
  };

  function createWebApp(webAllowedRedirects: string[]) {
    const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
    const repository = createMemoryAuthRepository();
    const rateLimitRepository = createMemoryRateLimitRepository();
    const config = createTestConfig({
      webAllowedRedirects,
      apiBaseUrl: "https://api.aivo.website",
    });

    const app = createAuthRoutes({
      config,
      repository,
      rateLimitRepository,
      emailService: createRecordingEmailService(),
      providers: { google: provider },
      now: clock.now,
      allowedOrigins: config.webAllowedRedirects,
    });

    return { app };
  }

  async function completeSignIn(
    app: ReturnType<typeof createWebApp>["app"],
    redirect: string | null,
  ) {
    const query = redirect ? `&redirect=${encodeURIComponent(redirect)}` : "";
    const start = await app.request(`/oauth/google?client=web${query}`);
    expect(start.status).toBe(302);

    const authorizeUrl = new URL(start.headers.get("location") ?? "");
    const state = authorizeUrl.searchParams.get("state") ?? "";

    return app.request(
      `/oauth/google/callback?state=${encodeURIComponent(state)}&code=auth-code`,
    );
  }

  it("returns the visitor to the web app that started the sign-in", async () => {
    const { app } = createWebApp([
      "https://web.aivo.website",
      "http://localhost:5173",
    ]);

    const callback = await completeSignIn(app, "http://localhost:5173");

    expect(callback.status).toBe(302);
    expect(callback.headers.get("location") ?? "").toContain(
      "http://localhost:5173",
    );
  });

  it("falls back to the first allowlisted origin without a destination", async () => {
    const { app } = createWebApp([
      "https://web.aivo.website",
      "http://localhost:5173",
    ]);

    const callback = await completeSignIn(app, null);

    // The first entry is the production web app. A local development origin
    // may never be the first entry, or a sign-in from the production web app
    // lands on localhost.
    expect(callback.headers.get("location") ?? "").toContain(
      "https://web.aivo.website",
    );
  });

  it("rejects a destination that is not on the allowlist", async () => {
    const { app } = createWebApp([
      "https://web.aivo.website",
      "http://localhost:5173",
    ]);

    const callback = await completeSignIn(app, "https://evil.example.com");

    expect(callback.headers.get("location") ?? "").toContain(
      "https://web.aivo.website",
    );
    expect(callback.headers.get("location") ?? "").not.toContain(
      "evil.example.com",
    );
  });

  it("sets a secure session cookie for a https API", async () => {
    const { app } = createWebApp(["https://web.aivo.website"]);

    const callback = await completeSignIn(app, null);

    const cookie = callback.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Lax");
  });
});
