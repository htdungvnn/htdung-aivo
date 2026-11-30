import { env } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import app from "../src/index";
import { applyMigrations, resetDatabase, resetKv, TEST_SECRET } from "./helpers";

/**
 * The routes read the Cloudflare bindings from the request context. A test
 * request has to carry them explicitly, the same way the runtime does.
 */
const request = (path: string, init?: RequestInit, allowedOrigins?: string) =>
  app.request(
    path,
    init,
    {
      DB: env.DB,
      AUTH_OTP: env.AUTH_OTP,
      AUTH_SECRET: TEST_SECRET,
      ...(allowedOrigins ? { ALLOWED_ORIGINS: allowedOrigins } : {}),
    } as unknown as CloudflareBindings,
  );

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

describe("cors", () => {
  beforeAll(async () => {
    await applyMigrations();
  });

  beforeEach(async () => {
    await resetDatabase();
    await resetKv();
  });

  it("allows the local web origin", async () => {
    const response = await request("/auth/otp/request", {
      ...json({ email: "user@example.com" }),
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:8788",
      },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:8788",
    );
  });

  it("allows the production web origin", async () => {
    const response = await request("/auth/otp/request", {
      ...json({ email: "user@example.com" }),
      headers: {
        "content-type": "application/json",
        origin: "https://aivo.website",
      },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "https://aivo.website",
    );
  });

  it("answers the preflight request of the production web origin", async () => {
    const response = await request("/auth/otp/request", {
      method: "OPTIONS",
      headers: {
        origin: "https://aivo.website",
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "https://aivo.website",
    );
  });

  it("answers the preflight request of the local web origin", async () => {
    const response = await request("/auth/otp/request", {
      method: "OPTIONS",
      headers: {
        origin: "http://localhost:8788",
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:8788",
    );
    expect(response.headers.get("access-control-allow-methods")).toContain(
      "POST",
    );
  });

  it("refuses an origin that is not on the allowlist", async () => {
    const response = await request("/auth/otp/request", {
      ...json({ email: "user@example.com" }),
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example.com",
      },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("uses the configured allowlist instead of the local defaults", async () => {
    const response = await request(
      "/auth/otp/request",
      {
        ...json({ email: "user@example.com" }),
        headers: {
          "content-type": "application/json",
          origin: "https://app.aivo.app",
        },
      },
      "https://app.aivo.app",
    );

    expect(response.headers.get("access-control-allow-origin")).toBe(
      "https://app.aivo.app",
    );

    const local = await request(
      "/auth/otp/request",
      {
        ...json({ email: "user@example.com" }),
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:8788",
        },
      },
      "https://app.aivo.app",
    );

    expect(local.headers.get("access-control-allow-origin")).toBeNull();
  });
});
