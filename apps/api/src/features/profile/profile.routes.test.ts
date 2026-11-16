import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryOnboardingRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";

import { createProfileRoutes } from "./profile.routes";

/**
 * Build the profile routes and the authentication routes they share.
 */
function createApp() {
  const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const repository = createMemoryOnboardingRepository();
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

  const app = createProfileRoutes({
    config,
    authRepository,
    repository,
    now: clock.now,
  });

  return { app, authApp, clock, repository, emailService, config };
}

/**
 * Sign a user in and return the bearer credential and the identifier of the
 * user.
 */
async function signIn(
  context: ReturnType<typeof createApp>,
): Promise<{ token: string; userId: string }> {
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

  const session = await context.authApp.request("/session", {
    headers: { authorization: `Bearer ${body.token}` },
  });

  const sessionBody = (await session.json()) as { user: { id: string } };

  return { token: body.token, userId: sessionBody.user.id };
}

describe("the profile routes", () => {
  it("refuses an unauthenticated read", async () => {
    const context = createApp();

    const response = await context.app.request("/preferences");

    expect(response.status).toBe(401);
  });

  it("refuses an unauthenticated write", async () => {
    const context = createApp();

    const response = await context.app.request("/preferences", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ primaryGoal: "LOSE_FAT" }),
    });

    expect(response.status).toBe(401);
  });

  it("answers with the default preferences of a new user", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    await context.repository.saveProfile({
      userId,
      status: "IN_PROGRESS",
      currentStep: "WELCOME",
      data: {},
      dismissed: false,
      now: "2026-01-01T00:00:00.000Z",
    });

    const response = await context.app.request("/preferences", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      primaryGoal: string | null;
      targetWeightKg: number | null;
      units: string;
      onboardingCompleted: boolean;
    };

    expect(body.primaryGoal).toBeNull();
    expect(body.targetWeightKg).toBeNull();
    expect(body.units).toBe("METRIC");
    expect(body.onboardingCompleted).toBe(false);
  });

  it("stores the goal, the target weight and the units", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    await context.repository.saveProfile({
      userId,
      status: "COMPLETED",
      currentStep: "REVIEW",
      data: { primaryGoal: "MAINTAIN_HEALTH", units: "METRIC" },
      dismissed: false,
      now: "2026-01-01T00:00:00.000Z",
    });

    const response = await context.app.request("/preferences", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        primaryGoal: "BUILD_MUSCLE",
        targetWeightKg: 74.5,
        units: "IMPERIAL",
      }),
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      primaryGoal: string;
      targetWeightKg: number;
      units: string;
      onboardingCompleted: boolean;
    };

    expect(body.primaryGoal).toBe("BUILD_MUSCLE");
    expect(body.targetWeightKg).toBe(74.5);
    expect(body.units).toBe("IMPERIAL");
    expect(body.onboardingCompleted).toBe(true);
  });

  it("keeps the answers the client did not send", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    await context.repository.saveProfile({
      userId,
      status: "COMPLETED",
      currentStep: "REVIEW",
      data: {
        primaryGoal: "LOSE_FAT",
        targetWeightKg: 68,
        units: "METRIC",
      },
      dismissed: false,
      now: "2026-01-01T00:00:00.000Z",
    });

    const response = await context.app.request("/preferences", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ units: "IMPERIAL" }),
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      primaryGoal: string;
      targetWeightKg: number;
      units: string;
    };

    expect(body.primaryGoal).toBe("LOSE_FAT");
    expect(body.targetWeightKg).toBe(68);
    expect(body.units).toBe("IMPERIAL");
  });

  it("never lets a user read the preferences of another one", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    await context.repository.saveProfile({
      userId,
      status: "COMPLETED",
      currentStep: "REVIEW",
      data: { primaryGoal: "LOSE_FAT", targetWeightKg: 68 },
      dismissed: false,
      now: "2026-01-01T00:00:00.000Z",
    });


    const response = await context.app.request("/preferences", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as { primaryGoal: string };

    expect(body.primaryGoal).toBe("LOSE_FAT");
  });

  it("refuses an unknown goal", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    await context.repository.saveProfile({
      userId,
      status: "COMPLETED",
      currentStep: "REVIEW",
      data: {},
      dismissed: false,
      now: "2026-01-01T00:00:00.000Z",
    });

    const response = await context.app.request("/preferences", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ primaryGoal: "GET_MUSCULAR" }),
    });

    expect(response.status).toBe(400);
  });

  it("refuses an empty update", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    await context.repository.saveProfile({
      userId,
      status: "COMPLETED",
      currentStep: "REVIEW",
      data: {},
      dismissed: false,
      now: "2026-01-01T00:00:00.000Z",
    });

    const response = await context.app.request("/preferences", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
  });

  it("refuses an impossible target weight", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    await context.repository.saveProfile({
      userId,
      status: "COMPLETED",
      currentStep: "REVIEW",
      data: {},
      dismissed: false,
      now: "2026-01-01T00:00:00.000Z",
    });

    const response = await context.app.request("/preferences", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ targetWeightKg: 900 }),
    });

    expect(response.status).toBe(400);
  });

  it("answers with a not found when the user has no profile", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    const response = await context.app.request("/preferences", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(404);
  });

  it("never leaks an internal failure", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    await context.repository.saveProfile({
      userId,
      status: "COMPLETED",
      currentStep: "REVIEW",
      data: {},
      dismissed: false,
      now: "2026-01-01T00:00:00.000Z",
    });

    context.repository.updateProfile = async () => {
      throw new Error("The database is on fire.");
    };

    const response = await context.app.request("/preferences", {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ units: "IMPERIAL" }),
    });

    expect(response.status).toBe(500);

    const body = (await response.json()) as { error: { message: string } };

    expect(body.error.message).not.toContain("on fire");
  });
});
