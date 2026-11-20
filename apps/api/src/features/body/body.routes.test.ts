import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryBodyRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";
import type { HealthSnapshotRecomputer } from "../health/health-snapshot.recomputer";

import { createBodyRoutes } from "./body.routes";

/**
 * Build the body routes and the authentication routes they share.
 */
function createApp() {
  const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const repository = createMemoryBodyRepository();
  const emailService = createRecordingEmailService();
  const config = createTestConfig();
  const triggers: { userId: string; trigger: string }[] = [];
  const healthSnapshotService: HealthSnapshotRecomputer = {
    recomputeQuietly: async (userId, trigger) => {
      triggers.push({ userId, trigger });
    },
  };

  const authApp = createAuthRoutes({
    config,
    repository: authRepository,
    rateLimitRepository: {
      consume: async () => ({ allowed: true, remaining: 0 }),
    },
    emailService,
    providers: {},
    now: clock.now,
    allowedOrigins: config.webAllowedRedirects,
  });

  const app = createBodyRoutes({
    config,
    authRepository,
    repository,
    healthSnapshotService,
    now: clock.now,
    generateId: () => "measurement-1",
  });

  return { app, authApp, clock, repository, emailService, config, triggers };
}

/**
 * Sign a user in and return the bearer credential.
 */
async function signIn(context: ReturnType<typeof createApp>): Promise<string> {
  await context.authApp.request("/email/otp/request", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "hello@example.com" }),
  });

  const code = context.emailService.sent[0]!.code;

  const response = await context.authApp.request("/email/otp/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "hello@example.com",
      code,
      client: "mobile",
    }),
  });

  const body = (await response.json()) as { token: string };

  return body.token;
}

/**
 * A valid measurement.
 */
function measurement(overrides: Record<string, unknown> = {}) {
  return {
    weightKg: 76.4,
    measuredAt: "2026-01-01T07:30:00.000Z",
    ...overrides,
  };
}

describe("the body routes", () => {
  it("refuses an unauthenticated upload", async () => {
    const context = createApp();

    const response = await context.app.request("/measurements", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(measurement()),
    });

    expect(response.status).toBe(401);
  });

  it("refuses an unauthenticated read", async () => {
    const context = createApp();

    const response = await context.app.request("/measurements");

    expect(response.status).toBe(401);
  });

  it("rejects a weight that is not plausible", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/measurements", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(measurement({ weightKg: 900 })),
    });

    expect(response.status).toBe(400);
  });

  it("rejects a measurement without a moment", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/measurements", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ weightKg: 76.4 }),
    });

    expect(response.status).toBe(400);
  });

  it("stores a valid measurement", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/measurements", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(measurement()),
    });

    expect(response.status).toBe(201);

    const body = (await response.json()) as { weightKg: number };

    expect(body.weightKg).toBe(76.4);
  });

  it("keeps one measurement per moment", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/measurements", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(measurement()),
    });

    await context.app.request("/measurements", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(measurement({ weightKg: 76.1 })),
    });

    const response = await context.app.request("/measurements", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      measurements: { weightKg: number }[];
    };

    expect(body.measurements).toHaveLength(1);
    expect(body.measurements[0]!.weightKg).toBe(76.1);
  });

  it("recomputes the health state right after the measurement", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/measurements", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(measurement()),
    });

    expect(context.triggers).toEqual([
      { userId: expect.any(String), trigger: "BODY_MEASURED" },
    ]);
  });

  it("lists the measurements of the user", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/measurements", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(measurement()),
    });

    await context.app.request("/measurements", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(
        measurement({
          weightKg: 76.2,
          measuredAt: "2026-01-02T07:30:00.000Z",
        }),
      ),
    });

    const response = await context.app.request("/measurements", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      measurements: { weightKg: number }[];
    };

    expect(body.measurements).toHaveLength(2);
    expect(body.measurements[0]!.weightKg).toBe(76.4);
  });

  it("rejects an invalid range", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/measurements?from=2026-01-05", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(400);
  });

  it("answers with the public error shape", async () => {
    const context = createApp();

    const response = await context.app.request("/measurements", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(measurement()),
    });

    const body = (await response.json()) as {
      error: { code: string; message: string };
    };

    expect(body.error.code).toBe("SESSION_INVALID");
    expect(body.error.message.length).toBeGreaterThan(0);
  });
});
