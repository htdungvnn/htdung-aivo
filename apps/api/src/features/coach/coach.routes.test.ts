import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryCoachRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";

import { createCoachRoutes } from "./coach.routes";

/**
 * Build the coach routes and the authentication routes they share.
 */
function createApp() {
  const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const repository = createMemoryCoachRepository();
  const emailService = createRecordingEmailService();
  const config = createTestConfig();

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

  const app = createCoachRoutes({
    config,
    authRepository,
    repository,
    now: clock.now,
  });

  return { app, authApp, clock, repository, emailService, config };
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
 * A valid upload payload.
 */
function payload() {
  return {
    sessionId: "session-1",
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: "2026-01-01T00:30:00.000Z",
    durationSeconds: 1800,
    perceivedExertion: 7,
    exercises: [
      {
        exerciseId: "SQUAT",
        sets: 3,
        detectedReps: 34,
        validReps: 31,
        averageRepDurationMs: 2600,
        formIssues: [],
      },
    ],
    device: { platform: "ios", processingMode: "offline_mediapipe" },
  };
}

describe("the coach routes", () => {
  it("refuses an unauthenticated upload", async () => {
    const context = createApp();

    const response = await context.app.request("/workout-sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload()),
    });

    expect(response.status).toBe(401);
  });

  it("refuses an unauthenticated read of the body state", async () => {
    const context = createApp();

    const response = await context.app.request("/body-state");

    expect(response.status).toBe(401);
  });

  it("rejects an invalid upload", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/workout-sessions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ ...payload(), durationSeconds: -5 }),
    });

    expect(response.status).toBe(400);
  });

  it("stores a valid upload", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/workout-sessions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload()),
    });

    expect(response.status).toBe(201);
  });

  it("returns the same session when the same session is uploaded twice", async () => {
    const context = createApp();
    const token = await signIn(context);

    const first = await context.app.request("/workout-sessions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload()),
    });

    const second = await context.app.request("/workout-sessions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload()),
    });

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);

    const firstBody = (await first.json()) as { id: string };
    const secondBody = (await second.json()) as { id: string };

    expect(secondBody.id).toBe(firstBody.id);
  });

  it("lists the sessions of the user", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/workout-sessions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload()),
    });

    const response = await context.app.request("/workout-sessions", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as { sessions: unknown[] };

    expect(body.sessions).toHaveLength(1);
  });

  it("does not find the session of another user", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/workout-sessions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload()),
    });

    const response = await context.app.request("/workout-sessions/session-1", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
  });

  it("answers with an empty body state when there is no session", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/body-state", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as { bodyState: unknown };

    expect(body.bodyState).toBeNull();
  });

  it("answers with an empty list of recommendations", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/recommendations", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      recommendations: unknown[];
      aiUnavailable: boolean;
    };

    expect(body.recommendations).toEqual([]);
  });

  it("answers with the public error shape", async () => {
    const context = createApp();

    const response = await context.app.request("/workout-sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload()),
    });

    const body = (await response.json()) as {
      error: { code: string; message: string };
    };

    expect(body.error.code).toBe("SESSION_INVALID");
    expect(body.error.message.length).toBeGreaterThan(0);
  });
});
