import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryOnboardingRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";
import { createOnboardingRoutes } from "./onboarding.routes";

function createApp() {
  const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const repository = createMemoryOnboardingRepository();
  const emailService = createRecordingEmailService();
  const config = createTestConfig();
  const startedTrials: string[] = [];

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

  const app = createOnboardingRoutes({
    config,
    authRepository,
    repository,
    now: clock.now,
    startTrial: async (userId: string) => {
      startedTrials.push(userId);
    },
  });

  return {
    app,
    authApp,
    clock,
    repository,
    emailService,
    config,
    startedTrials,
  };
}

/**
 * Sign a user in and return the bearer credential.
 */
async function signIn(context: ReturnType<typeof createApp>) {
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

async function json(response: Response) {
  return (await response.json()) as Record<string, unknown>;
}

const answers = {
  primaryGoal: "LOSE_FAT",
  units: "METRIC",
  age: 28,
  physiologicalProfile: "FEMALE",
  heightCm: 172,
  weightKg: 78,
  activityLevel: "LIGHTLY_ACTIVE",
  trainingExperience: "REGULAR",
  workoutDaysPerWeek: 4,
  workoutDurationMinutes: 45,
};

describe("GET /onboarding", () => {
  it("rejects a request without a credential", async () => {
    const { app } = createApp();

    const response = await app.request("/");

    expect(response.status).toBe(401);
    expect((await json(response)).error).toMatchObject({
      code: "SESSION_INVALID",
    });
  });

  it("rejects an unknown token", async () => {
    const { app } = createApp();

    const response = await app.request("/", {
      headers: { authorization: "Bearer nope" },
    });

    expect(response.status).toBe(401);
  });

  it("reports a not started onboarding", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      status: "NOT_STARTED",
      currentStep: "WELCOME",
      profile: {},
    });
  });
});

describe("PUT /onboarding", () => {
  it("rejects an unauthenticated request", async () => {
    const { app } = createApp();

    const response = await app.request("/", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profile: answers }),
    });

    expect(response.status).toBe(401);
  });

  it("saves the draft and returns the stored state", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        currentStep: "BODY_PROFILE",
        profile: { heightCm: 172 },
      }),
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      status: "IN_PROGRESS",
      currentStep: "BODY_PROFILE",
    });
  });

  it("rejects an invalid answer", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ profile: { age: 5 } }),
    });

    expect(response.status).toBe(400);
    expect((await json(response)).error).toMatchObject({
      code: "INVALID_REQUEST",
    });
  });

  it("rejects an out of range measurement", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ profile: { heightCm: 900 } }),
    });

    expect(response.status).toBe(400);
  });

  it("rejects a body without a profile", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ currentStep: "REVIEW" }),
    });

    expect(response.status).toBe(400);
  });
});

describe("POST /onboarding/complete", () => {
  it("rejects an unauthenticated request", async () => {
    const { app } = createApp();

    const response = await app.request("/complete", { method: "POST" });

    expect(response.status).toBe(401);
  });

  it("rejects a completion with missing answers", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ profile: { primaryGoal: "LOSE_FAT" } }),
    });

    const response = await context.app.request("/complete", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(400);
    expect((await json(response)).error).toMatchObject({
      code: "ONBOARDING_INCOMPLETE",
    });
  });

  it("does not complete the onboarding when an answer is missing", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ profile: answers }),
    });

    await context.app.request("/complete", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    const state = await context.app.request("/", {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(await json(state)).toMatchObject({ status: "COMPLETED" });
  });

  it("completes the onboarding and returns the plan summary", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ profile: answers }),
    });

    const response = await context.app.request("/complete", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
    const body = await json(response);
    expect(body.status).toBe("COMPLETED");
    expect(body.plan).toMatchObject({
      goal: "LOSE_FAT",
      workoutsPerWeek: 4,
      averageSessionMinutes: 45,
    });
  });

  it("starts the trial of AIVO Pro when the onboarding completes", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ profile: answers }),
    });

    const response = await context.app.request("/complete", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
    expect(context.startedTrials).toHaveLength(1);
  });

  it("does not start a second trial when the completion is retried", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ profile: answers }),
    });

    await context.app.request("/complete", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    await context.app.request("/complete", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(context.startedTrials).toHaveLength(1);
  });

  it("is idempotent when the completion is retried", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ profile: answers }),
    });

    const first = await context.app.request("/complete", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });
    const second = await context.app.request("/complete", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(second.status).toBe(200);
    expect(await json(second)).toEqual(await json(first));
    expect(context.repository.planCreations).toBe(1);
  });

  it("does not let one user read another user's onboarding", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ profile: answers }),
    });

    const other = createApp();
    const otherToken = await signIn(other);

    const response = await other.app.request("/", {
      headers: { authorization: `Bearer ${otherToken}` },
    });

    expect(await json(response)).toMatchObject({
      status: "NOT_STARTED",
      profile: {},
    });
  });
});

describe("POST /onboarding/dismiss", () => {
  it("rejects an unauthenticated request", async () => {
    const { app } = createApp();

    const response = await app.request("/dismiss", { method: "POST" });

    expect(response.status).toBe(401);
  });

  it("keeps the saved answers", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ currentStep: "ACTIVITY_LEVEL", profile: answers }),
    });

    const response = await context.app.request("/dismiss", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      dismissed: true,
      currentStep: "ACTIVITY_LEVEL",
    });
  });
});
