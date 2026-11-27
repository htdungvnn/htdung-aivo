import { describe, expect, it } from "vitest";

import { copyText } from "@aivo/i18n";
import type { CopyDescriptor } from "@aivo/types";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryBodyRepository,
  createMemoryCatalogRepository,
  createMemoryCoachChatRepository,
  createMemoryCoachRepository,
  createMemoryHealthRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";
import { CoachChatContextBuilder } from "./chat.context";

import { createCoachRoutes } from "./coach.routes";

/**
 * The route of the recommendations.
 *
 * The endpoint is the contract between the API and the two clients, so the
 * route is the place where the shape of the answer is proven: a
 * recommendation carries the key of its sentence and never a sentence.
 */

/**
 * Build the coach routes and the authentication routes they share.
 */
function createApp() {
  const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const repository = createMemoryCoachRepository();
  const chatRepository = createMemoryCoachChatRepository();
  const healthRepository = createMemoryHealthRepository();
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
    chatRepository,
    healthRepository,
    catalogRepository: createMemoryCatalogRepository(),
    contextBuilder: new CoachChatContextBuilder({
      bodyRepository: createMemoryBodyRepository(),
      coachRepository: repository,
      nutritionRepository: createMemoryNutritionRepository(),
      onboardingRepository: createMemoryOnboardingRepository(),
      healthRepository,
      now: clock.now,
    }),
    rateLimitContext: {
      repository: { consume: async () => ({ allowed: true, remaining: 0 }) },
      secret: config.sessionSecret,
      now: clock.now,
    },
    now: clock.now,
  });

  return { app, authApp, authRepository, clock, repository, healthRepository, emailService };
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

describe("the route of the recommendations", () => {
  it("answers with a descriptor and not with a sentence", async () => {
    const context = createApp();
    const token = await signIn(context);

    const user = await context.authRepository.findUserByEmail(
      "hello@example.com",
    );

    await context.healthRepository.saveSnapshot({
      id: "snapshot-1",
      userId: user!.id,
      date: "2026-01-01",
      timezone: "Asia/Ho_Chi_Minh",
      nutritionTarget: null,
      bodyState: {
        readiness: "READY",
        muscleGroups: [],
        nutrition: {
          remainingProteinGrams: 40,
          remainingCalories: 100,
        },
      } as never,
      recovery: null,
      load: null,
      dailySteps: null,
      missingInputs: [],
      computedAt: "2026-01-01T00:00:00.000Z",
    });

    const response = await context.app.request("/recommendations", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      recommendations: {
        title: CopyDescriptor;
        reason: CopyDescriptor;
      }[];
      aiUnavailable: boolean;
    };

    expect(body.aiUnavailable).toBe(false);
    expect(body.recommendations.length).toBeGreaterThan(0);

    for (const recommendation of body.recommendations) {
      // The answer never carries a sentence: it carries the key of the
      // sentence and the numbers it is based on.
      expect(typeof recommendation.title.key).toBe("string");
      expect(typeof recommendation.reason.key).toBe("string");

      // The client renders the sentence in the language of the reader.
      expect(copyText("vi", recommendation.title).length).toBeGreaterThan(0);
      expect(copyText("en", recommendation.reason).length).toBeGreaterThan(0);
    }
  });
});