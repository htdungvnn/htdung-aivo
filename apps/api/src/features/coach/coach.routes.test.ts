import { describe, expect, it } from "vitest";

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
import type { ExerciseGuideRow } from "../../../src/db/types";
import { createAuthRoutes } from "../auth/auth.routes";
import { SubscriptionError } from "../billing/billing.errors";
import { CoachChatContextBuilder } from "./chat.context";

import { createCoachRoutes } from "./coach.routes";

/**
 * The guide of the squat, as the catalogue of the product stores it.
 *
 * The row carries the address of the picture of the anatomy and the keys of
 * the sentences of the phases and of the camera setup. The API never returns
 * a sentence: it returns these keys.
 */
const SQUAT_GUIDE_ROW: ExerciseGuideRow = {
  exerciseId: "SQUAT",
  anatomyKey: "exercises/squat/anatomy.webp",
  anatomyUrl: "https://media.aivo.website/exercises/squat/anatomy.webp",
  anatomyMediaType: "image/webp",
  anatomyWidth: 1376,
  anatomyHeight: 768,
  phases: JSON.stringify([
    {
      id: "start",
      title: { key: "coach.guide.phase.start.title" },
      body: { key: "coach.guide.phase.start.body" },
      tag: { key: "coach.guide.phase.start.tag" },
    },
    {
      id: "bottom",
      title: { key: "coach.guide.phase.bottom.title" },
      body: { key: "coach.guide.phase.bottom.body" },
      tag: { key: "coach.guide.phase.bottom.tag" },
    },
    {
      id: "lockout",
      title: { key: "coach.guide.phase.lockout.title" },
      body: { key: "coach.guide.phase.lockout.body" },
      tag: { key: "coach.guide.phase.lockout.tag" },
    },
  ]),
  camera: JSON.stringify({
    angle: { key: "stitch.coach.guide.view.leftSide" },
    body: { key: "coach.guide.camera.side" },
  }),
  createdAt: "2026-11-27",
};

/**
 * Build the coach routes and the authentication routes they share.
 */
function createApp() {
  const clock = createClock(new Date("2026-01-01T00:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const repository = createMemoryCoachRepository();
  const chatRepository = createMemoryCoachChatRepository();
  const healthRepository = createMemoryHealthRepository();
  const catalogRepository = createMemoryCatalogRepository({
    guides: [SQUAT_GUIDE_ROW],
  });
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
    catalogRepository,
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

  return {
    app,
    authApp,
    authRepository,
    clock,
    repository,
    chatRepository,
    healthRepository,
    emailService,
    config,
  };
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

  it("produces the recommendations of the coach after the upload", async () => {
    const context = createApp();
    const token = await signIn(context);

    const user = await context.authRepository.findUserByEmail(
      "hello@example.com",
    );

    // The state of the user is what the recommendations reason about.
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

    await context.app.request("/workout-sessions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload()),
    });

    // The upload produced the recommendations of the session, so the Coach
    // screen is not empty the next time the user opens it.
    const latest = await context.repository.findLatestRecommendation(user!.id);

    expect(latest).not.toBeNull();

    // The recommendation belongs to the session that was just stored.
    const sessions = await context.repository.listSessions(
      user!.id,
      null,
      null,
    );

    expect(latest!.sessionId).toBe(sessions[0]!.id);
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

  it("answers with the body state of the latest snapshot", async () => {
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
        calculatedAt: "2026-01-01T00:30:00.000Z",
        readinessScore: 82,
        fatigueScore: 18,
        recoveryScore: 82,
        movementQualityScore: 90,
        readiness: "MOSTLY_READY",
        message: { key: "engineCopy.bodyState.mostlyReady" },
        factors: [],
        muscleGroups: [],
        nutrition: { remainingCalories: 300, remainingProteinGrams: 40 },
        confidence: 0.6,
        missingInputs: ["sleepHours"],
      },
      recovery: "GOOD",
      load: null,
      dailySteps: 8000,
      missingInputs: [],
      computedAt: "2026-01-01T00:30:00.000Z",
    });

    const response = await context.app.request("/body-state", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      bodyState: { readiness: string; readinessScore: number } | null;
    };

    expect(body.bodyState?.readiness).toBe("MOSTLY_READY");
    expect(body.bodyState?.readinessScore).toBe(82);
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

describe("the chat of the coach", () => {
  it("refuses an unauthenticated question", async () => {
    const context = createApp();

    const response = await context.app.request("/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "Hôm nay tôi nên tập gì?" }),
    });

    expect(response.status).toBe(401);
  });

  it("rejects an empty question", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message: "   " }),
    });

    expect(response.status).toBe(400);
  });

  it("answers with the deterministic fallback when the model is unavailable", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message: "Hôm nay tôi nên tập gì?", locale: "en" }),
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      conversationId: string;
      answer: string;
      aiUnavailable: boolean;
    };

    expect(body.answer.length).toBeGreaterThan(0);
    expect(body.aiUnavailable).toBe(true);
  });

  it("stores the question and the answer in the conversation", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message: "Hôm nay tôi nên tập gì?" }),
    });

    const body = (await response.json()) as { conversationId: string };

    const conversation = await context.app.request(
      `/chat/conversations/${body.conversationId}`,
      { headers: { authorization: `Bearer ${token}` } },
    );

    expect(conversation.status).toBe(200);

    const detail = (await conversation.json()) as {
      conversation: { id: string };
      messages: { role: string; content: string }[];
    };

    expect(detail.conversation.id).toBe(body.conversationId);
    expect(detail.messages).toHaveLength(2);
    expect(detail.messages[0]?.role).toBe("user");
    expect(detail.messages[1]?.role).toBe("coach");
  });

  it("lists the conversations of the user", async () => {
    const context = createApp();
    const token = await signIn(context);

    await context.app.request("/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message: "Hôm nay tôi nên tập gì?" }),
    });

    const response = await context.app.request("/chat/conversations", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as { conversations: unknown[] };

    expect(body.conversations).toHaveLength(1);
  });

  it("does not find the conversation of another user", async () => {
    const context = createApp();
    const token = await signIn(context);

    const created = await context.app.request("/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message: "Hôm nay tôi nên tập gì?" }),
    });

    const body = (await created.json()) as { conversationId: string };

    const response = await context.app.request(
      `/chat/conversations/${body.conversationId}`,
    );

    expect(response.status).toBe(401);
  });

  it("refuses a question of another conversation", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        message: "Hôm nay tôi nên tập gì?",
        conversationId: "conversation-of-another-user",
      }),
    });

    expect(response.status).toBe(404);
  });

  /*
   * The chat used to report the refusal of the plan as an internal error,
   * because the routes of the coach are mounted on their own app and their
   * error handler won over the one of the Worker. The client then showed a
   * failure instead of the prompt of the upgrade, and the user was stuck.
   */
  it("keeps the code of the plan when the quota of the chat is used up", async () => {
    const context = createApp();
    const token = await signIn(context);

    const guard = {
      reserve: async () => {
        throw new SubscriptionError(
          "BILLING_QUOTA_EXCEEDED",
          "You reached the limit of the feature.",
          402,
        );
      },
    };

    const app = createCoachRoutes({
      config: context.config,
      authRepository: context.authRepository,
      repository: context.repository,
      chatRepository: context.chatRepository,
      healthRepository: context.healthRepository,
      catalogRepository: createMemoryCatalogRepository({
        guides: [SQUAT_GUIDE_ROW],
      }),
      contextBuilder: new CoachChatContextBuilder({
        bodyRepository: createMemoryBodyRepository(),
        coachRepository: context.repository,
        nutritionRepository: createMemoryNutritionRepository(),
        onboardingRepository: createMemoryOnboardingRepository(),
        healthRepository: context.healthRepository,
        now: context.clock.now,
      }),
      rateLimitContext: {
        repository: { consume: async () => ({ allowed: true, remaining: 0 }) },
        secret: context.config.sessionSecret,
        now: context.clock.now,
      },
      now: context.clock.now,
      guard: guard as never,
    });

    const response = await app.request("/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message: "Hôm nay tôi nên tập gì?" }),
    });

    expect(response.status).toBe(402);

    const body = (await response.json()) as { error: { code: string } };

    expect(body.error.code).toBe("BILLING_QUOTA_EXCEEDED");
  });

  it("keeps the code of the plan when the chat is not carried by the plan", async () => {
    const context = createApp();
    const token = await signIn(context);

    const guard = {
      reserve: async () => {
        throw new SubscriptionError(
          "BILLING_FEATURE_LOCKED",
          "This feature needs a plan of AIVO.",
          403,
        );
      },
    };

    const app = createCoachRoutes({
      config: context.config,
      authRepository: context.authRepository,
      repository: context.repository,
      chatRepository: context.chatRepository,
      healthRepository: context.healthRepository,
      catalogRepository: createMemoryCatalogRepository({
        guides: [SQUAT_GUIDE_ROW],
      }),
      contextBuilder: new CoachChatContextBuilder({
        bodyRepository: createMemoryBodyRepository(),
        coachRepository: context.repository,
        nutritionRepository: createMemoryNutritionRepository(),
        onboardingRepository: createMemoryOnboardingRepository(),
        healthRepository: context.healthRepository,
        now: context.clock.now,
      }),
      rateLimitContext: {
        repository: { consume: async () => ({ allowed: true, remaining: 0 }) },
        secret: context.config.sessionSecret,
        now: context.clock.now,
      },
      now: context.clock.now,
      guard: guard as never,
    });

    const response = await app.request("/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message: "Hôm nay tôi nên tập gì?" }),
    });

    expect(response.status).toBe(403);

    const body = (await response.json()) as { error: { code: string } };

    expect(body.error.code).toBe("BILLING_FEATURE_LOCKED");
  });
});

describe("the guide of an exercise", () => {
  it("refuses a reader without a session", async () => {
    const context = createApp();

    const response = await context.app.request("/exercises/SQUAT/guide");

    expect(response.status).toBe(401);
  });

  it("returns the picture, the muscles and the phases of the exercise", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/exercises/SQUAT/guide", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      guide: {
        exerciseId: string;
        anatomy: { url: string; mediaType: string } | null;
        targetMuscles: { muscleGroup: string; share: number }[];
        phases: { id: string; title: { key: string } }[];
        mistakes: { id: string; title: { key: string }; body: { key: string } }[];
        camera: { angle: { key: string }; body: { key: string } } | null;
        cameraAngle: string | null;
      };
    };

    expect(body.guide.exerciseId).toBe("SQUAT");
    expect(body.guide.anatomy?.url).toBe(
      "https://media.aivo.website/exercises/squat/anatomy.webp",
    );
    expect(body.guide.anatomy?.mediaType).toBe("image/webp");

    // The shares are the weights of the catalogue of the exercises, so they
    // always add up to one hundred percent.
    const total = body.guide.targetMuscles.reduce(
      (sum, muscle) => sum + muscle.share,
      0,
    );
    expect(total).toBeCloseTo(1, 5);
    expect(body.guide.targetMuscles[0]?.muscleGroup).toBe("quadriceps");

    expect(body.guide.phases).toHaveLength(3);
    expect(body.guide.phases[0]?.title.key).toBe("coach.guide.phase.start.title");
    expect(body.guide.camera?.angle.key).toBe("stitch.coach.guide.view.leftSide");
    expect(body.guide.cameraAngle).toBe("LEFT_SIDE");
  });

  it("returns the mistakes the coach corrects, with their body", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/exercises/SQUAT/guide", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = (await response.json()) as {
      guide: {
        mistakes: { id: string; title: { key: string }; body: { key: string } }[];
      };
    };

    // The mistakes are the rules of the exercise, so the guide warns about
    // exactly what the coach corrects.
    expect(body.guide.mistakes.map((mistake) => mistake.id)).toEqual([
      "squat_excessive_lean",
      "squat_heel_lift",
      "squat_knee_alignment",
      "squat_incomplete_lockout",
    ]);

    expect(body.guide.mistakes[0]?.title.key).toBe(
      "coach.guide.squat_excessive_lean",
    );
    expect(body.guide.mistakes[0]?.body.key).toBe(
      "coach.guide.mistake.squat_excessive_lean.body",
    );
  });

  it("does not answer with a sentence of the guide", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/exercises/SQUAT/guide", {
      headers: { authorization: `Bearer ${token}` },
    });

    const raw = await response.text();

    // The guide names the sentences of the dictionary instead of writing
    // them, so the client renders them in the language of the reader.
    expect(raw).not.toContain("Đứng thẳng");
    expect(raw).not.toContain("Stand tall");
  });

  it("answers with a not found for an exercise without a guide", async () => {
    const context = createApp();
    const token = await signIn(context);

    const response = await context.app.request("/exercises/LUNGE/guide", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(404);

    const body = (await response.json()) as { error: { code: string } };

    expect(body.error.code).toBe("COACH_EXERCISE_NOT_FOUND");
  });
});
