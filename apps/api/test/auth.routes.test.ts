import { env } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createAuthService } from "../src/modules/auth/auth.service";
import app from "../src/index";
import {
  applyMigrations,
  createRecordingEmailSender,
  resetDatabase,
  resetKv,
  TEST_SECRET,
} from "./helpers";

/**
 * Issues an OTP through the service and returns the plaintext code.
 *
 * The code is hashed before it reaches KV, so the email sender is the only
 * place where it can still be read.
 */
const issueCode = async (
  email: ReturnType<typeof createRecordingEmailSender>,
  address = "user@example.com",
): Promise<string> => {
  const service = createAuthService({
    db: env.DB,
    kv: env.AUTH_OTP,
    secret: TEST_SECRET,
    emailSender: email.sender,
  });

  await service.requestOtp(address, "1.2.3.4");

  return email.sent[0].code;
};

/**
 * The routes read the Cloudflare bindings from the request context. A test
 * request has to carry them explicitly, the same way the runtime does.
 */
const request = (path: string, init?: RequestInit) =>
  app.request(
    path,
    init,
    {
      DB: env.DB,
      AUTH_OTP: env.AUTH_OTP,
      AUTH_SECRET: TEST_SECRET,
    } as unknown as CloudflareBindings,
  );

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

describe("auth routes", () => {
  beforeAll(async () => {
    await applyMigrations();
  });

  beforeEach(async () => {
    await resetDatabase();
    await resetKv();
  });

  it("serves the OpenAPI document", async () => {
    const response = await request("/openapi.json");

    expect(response.status).toBe(200);

    const document = (await response.json()) as {
      paths: Record<string, unknown>;
    };

    expect(document.paths["/auth/otp/request"]).toBeDefined();
    expect(document.paths["/auth/otp/verify"]).toBeDefined();
    expect(document.paths["/auth/google"]).toBeDefined();
    expect(document.paths["/auth/facebook"]).toBeDefined();
    expect(document.paths["/auth/me"]).toBeDefined();
  });

  it("rejects a request with an invalid email", async () => {
    const response = await request(
      "/auth/otp/request",
      json({ email: "nope" }),
    );

    expect(response.status).toBe(400);
  });

  it("rejects an OTP request without a body", async () => {
    const response = await request("/auth/otp/request", { method: "POST" });

    expect(response.status).toBe(400);
  });

  it("rejects a malformed OTP code", async () => {
    const response = await request(
      "/auth/otp/verify",
      json({ email: "user@example.com", code: "12" }),
    );

    expect(response.status).toBe(400);
  });

  it("rejects a verification with no pending OTP", async () => {
    const response = await request(
      "/auth/otp/verify",
      json({ email: "user@example.com", code: "123456" }),
    );

    expect(response.status).toBe(401);

    const body = (await response.json()) as { error: { code: string } };

    expect(body.error.code).toBe("OTP_INVALID");
  });

  it("refuses /auth/me without a token", async () => {
    const response = await request("/auth/me");

    expect(response.status).toBe(401);

    const body = (await response.json()) as { error: { code: string } };

    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("refuses /auth/me with a garbage token", async () => {
    const response = await request("/auth/me", {
      headers: { authorization: "Bearer not-a-real-token" },
    });

    expect(response.status).toBe(401);
  });

  it("refuses /auth/me with a token signed by another secret", async () => {
    const response = await request("/auth/me", {
      headers: {
        authorization:
          "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhdHRhY2tlciIsImlhdCI6MSwiZXhwIjo5OTk5OTk5OTksImlzcyI6ImFpdm8tYXBpIn0.wrongsignature",
      },
    });

    expect(response.status).toBe(401);
  });

  it("does not leak the OTP code in the request response", async () => {
    const response = await request(
      "/auth/otp/request",
      json({ email: "user@example.com" }),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as Record<string, unknown>;

    expect(body.sent).toBe(true);
    expect(JSON.stringify(body)).not.toMatch(/\d{6}/);
  });

  it("returns a session after a successful OTP verification", async () => {
    const email = createRecordingEmailSender();

    // The route uses the Cloudflare email binding, so the code is issued
    // through the service to learn the plaintext.
    const code = await issueCode(email);

    const response = await request(
      "/auth/otp/verify",
      json({ email: "user@example.com", code }),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      accessToken: string;
      expiresIn: number;
      user: { id: string; email: string };
    };

    expect(body.accessToken.split(".")).toHaveLength(3);
    expect(body.expiresIn).toBe(3600);
    expect(body.user.email).toBe("user@example.com");
  });

  it("authorizes /auth/me with a valid token", async () => {
    const email = createRecordingEmailSender();
    const code = await issueCode(email);

    const verify = await request(
      "/auth/otp/verify",
      json({ email: "user@example.com", code }),
    );

    const session = (await verify.json()) as {
      accessToken: string;
      user: { id: string };
    };

    const response = await request("/auth/me", {
      headers: { authorization: `Bearer ${session.accessToken}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as { id: string; email: string };

    expect(body.id).toBe(session.user.id);
    expect(body.email).toBe("user@example.com");
  });

  it("reports an unavailable provider instead of failing hard", async () => {
    const response = await request(
      "/auth/google",
      json({ credential: "some-credential" }),
    );

    expect(response.status).toBe(400);

    const body = (await response.json()) as { error: { code: string } };

    expect(body.error.code).toBe("PROVIDER_UNAVAILABLE");
  });

  it("rejects a provider credential without the field", async () => {
    const response = await request("/auth/google", json({}));

    expect(response.status).toBe(400);
  });

  it("answers a flooded OTP request with 429 instead of a server error", async () => {
    // The route uses the KV rate limiter, so the address has to be flooded
    // through the route itself.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(
        "/auth/otp/request",
        json({ email: "flood@example.com" }),
      );

      expect(response.status).toBe(200);
    }

    const response = await request(
      "/auth/otp/request",
      json({ email: "flood@example.com" }),
    );

    expect(response.status).toBe(429);

    const body = (await response.json()) as { error: { code: string } };

    expect(body.error.code).toBe("RATE_LIMITED");
  });

  it("answers a flooded OTP verification with 429 instead of a server error", async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(
        "/auth/otp/verify",
        json({ email: "flood@example.com", code: "000000" }),
      );

      expect(response.status).toBe(401);
    }

    const response = await request(
      "/auth/otp/verify",
      json({ email: "flood@example.com", code: "000000" }),
    );

    expect(response.status).toBe(429);

    const body = (await response.json()) as { error: { code: string } };

    expect(body.error.code).toBe("RATE_LIMITED");
  });
});
