import type { OnboardingProfile } from "@aivo/types";
import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryOnboardingRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";
import { PlanService } from "../onboarding/plan.service";

import { createProfileRoutes } from "./profile.routes";

/**
 * The body of the profile.
 *
 * The scenario that matters: a user who finished the onboarding before age
 * and sex were required has a plan without a nutrition target, and no way
 * to fix it. Editing the body gives them a target without touching the
 * training part of the plan.
 */

const NOW = "2026-11-19T04:00:00.000Z";

/** A profile completed before age and sex were required. */
const LEGACY_PROFILE: OnboardingProfile = {
  primaryGoal: "LOSE_FAT",
  units: "METRIC",
  heightCm: 168,
  weightKg: 68,
  activityLevel: "SEDENTARY",
  trainingExperience: "BEGINNER",
  workoutDaysPerWeek: 3,
  workoutDurationMinutes: 45,
};

const BODY = {
  age: 28,
  physiologicalProfile: "FEMALE",
  heightCm: 165,
  weightKg: 60,
} as const;

function createApp() {
  const clock = createClock(new Date(NOW));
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

  return { app, authApp, repository, emailService };
}

async function signIn(
  context: ReturnType<typeof createApp>,
  email: string,
): Promise<{ token: string; userId: string }> {
  const before = context.emailService.sent.length;

  await context.authApp.request("/email/otp/request", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });

  const code = context.emailService.sent[before]!.code;

  const response = await context.authApp.request("/email/otp/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, code, client: "mobile" }),
  });

  const { token } = (await response.json()) as { token: string };

  const session = await context.authApp.request("/session", {
    headers: { authorization: `Bearer ${token}` },
  });

  const { user } = (await session.json()) as { user: { id: string } };

  return { token, userId: user.id };
}

/** Store a finished onboarding with the plan it produced. */
async function completeLegacy(
  context: ReturnType<typeof createApp>,
  userId: string,
  profile: OnboardingProfile = LEGACY_PROFILE,
) {
  await context.repository.saveProfile({
    userId,
    status: "COMPLETED",
    currentStep: "REVIEW",
    data: profile,
    dismissed: false,
    now: NOW,
  });
  await context.repository.completeProfile(userId, NOW);
  await context.repository.createInitialPlan({
    id: `plan-${userId}`,
    userId,
    data: new PlanService().generate(profile, new Date(NOW)),
    now: NOW,
  });
}

function put(token: string, body: unknown) {
  return {
    method: "PUT",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  };
}

describe("the body of the profile", () => {
  it("refuses an unauthenticated read and write", async () => {
    const context = createApp();

    expect((await context.app.request("/body")).status).toBe(401);
    expect(
      (
        await context.app.request("/body", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(BODY),
        })
      ).status,
    ).toBe(401);
  });

  it("says what is missing for a profile completed without age and sex", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context, "an@example.com");
    await completeLegacy(context, userId);

    const response = await context.app.request("/body", {
      headers: { authorization: `Bearer ${token}` },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      age: null,
      physiologicalProfile: null,
      heightCm: 168,
      weightKg: 68,
      nutrition: null,
      hasPlan: true,
    });
  });

  it("gives a completed user a nutrition target and keeps the training", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context, "an@example.com");
    await completeLegacy(context, userId);
    const before = (await context.repository.findInitialPlan(userId))!.data;

    const response = await context.app.request("/body", put(token, BODY));
    const body = (await response.json()) as {
      nutrition: { dailyCalories: number; proteinGrams: number } | null;
    };

    const expected = new PlanService().nutrition({ ...LEGACY_PROFILE, ...BODY });

    expect(response.status).toBe(200);
    expect(body.nutrition).toEqual(expected);

    const after = (await context.repository.findInitialPlan(userId))!;
    expect(after.data.nutrition).toEqual(expected);
    // The rest of the plan never changes behind the user.
    expect(after.data.training).toEqual(before.training);
    expect(after.data.movement).toEqual(before.movement);
    expect(after.id).toBe(`plan-${userId}`);

    // The onboarding stays finished.
    const profile = await context.repository.findProfile(userId);
    expect(profile?.status).toBe("COMPLETED");
    expect(profile?.data).toMatchObject({ ...LEGACY_PROFILE, ...BODY });
  });

  it("refuses a value the onboarding would refuse", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context, "an@example.com");
    await completeLegacy(context, userId);

    for (const invalid of [
      { ...BODY, age: 9 },
      { ...BODY, heightCm: 40 },
      { ...BODY, weightKg: 1000 },
      { ...BODY, physiologicalProfile: "OTHER" },
      { age: 28 },
    ]) {
      const response = await context.app.request("/body", put(token, invalid));
      expect(response.status).toBe(400);
    }

    expect(
      (await context.repository.findInitialPlan(userId))!.data.nutrition,
    ).toBeNull();
  });

  it("never touches the body of another user", async () => {
    const context = createApp();
    const first = await signIn(context, "an@example.com");
    const second = await signIn(context, "binh@example.com");
    await completeLegacy(context, first.userId);
    await completeLegacy(context, second.userId);

    await context.app.request("/body", put(first.token, BODY));

    const other = await context.repository.findInitialPlan(second.userId);
    expect(other!.data.nutrition).toBeNull();
    expect((await context.repository.findProfile(second.userId))!.data.age).toBeUndefined();
  });

  it("stores the body of an unfinished onboarding without creating a plan", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context, "an@example.com");
    await context.repository.saveProfile({
      userId,
      status: "IN_PROGRESS",
      currentStep: "BASIC_PROFILE",
      data: { primaryGoal: "LOSE_FAT" },
      dismissed: false,
      now: NOW,
    });

    const response = await context.app.request("/body", put(token, BODY));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ nutrition: null, hasPlan: false });
    expect(await context.repository.findInitialPlan(userId)).toBeNull();
    expect(context.repository.planCreations).toBe(0);
  });

  it("answers 404 for a user without a profile", async () => {
    const context = createApp();
    const { token } = await signIn(context, "an@example.com");

    expect(
      (
        await context.app.request("/body", {
          headers: { authorization: `Bearer ${token}` },
        })
      ).status,
    ).toBe(404);
  });

  it("moves the target when the goal changes", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context, "an@example.com");
    await completeLegacy(context, userId, { ...LEGACY_PROFILE, ...BODY });
    const fatLoss = (await context.repository.findInitialPlan(userId))!.data;

    await context.app.request(
      "/preferences",
      put(token, { primaryGoal: "BUILD_MUSCLE" }),
    );

    const muscle = (await context.repository.findInitialPlan(userId))!.data;

    expect(muscle.goal).toBe("BUILD_MUSCLE");
    expect(muscle.nutrition!.dailyCalories).toBeGreaterThan(
      fatLoss.nutrition!.dailyCalories,
    );
    expect(muscle.training).toEqual(fatLoss.training);
  });
});
