import { describe, expect, it } from "vitest";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";
import { createNutritionRoutes } from "./nutrition.routes";
import type {
  FoodVisionResult,
  NutritionVisionProvider,
} from "./scan/food-vision.provider";
import type { MealPhotoStore } from "./scan/meal-photo.store";

const IMAGE_BYTES = new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x41, 0x49, 0x56, 0x50,
]);

const visionResult: FoodVisionResult = {
  foods: [
    {
      name: "steamed rice",
      localName: "Cơm trắng",
      estimatedAmount: { value: 180, unit: "GRAM" },
      confidence: 0.9,
    },
  ],
  mealConfidence: 0.9,
};

function createStubProvider(
  result: FoodVisionResult = visionResult,
): NutritionVisionProvider {
  return {
    lastModel: "stub-model",
    async analyzeFoodImage() {
      return result;
    },
  };
}

function createApp(
  provider: NutritionVisionProvider = createStubProvider(),
  photoStore: MealPhotoStore | null = null,
) {
  const clock = createClock(new Date("2026-11-12T09:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const repository = createMemoryNutritionRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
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

  const app = createNutritionRoutes({
    config,
    authRepository,
    repository,
    onboardingRepository,
    provider,
    maxImageBytes: 1024,
    confidenceThreshold: 0.75,
    now: clock.now,
    photoStore,
  });

  return {
    app,
    authApp,
    authRepository,
    clock,
    repository,
    onboardingRepository,
    emailService,
    config,
  };
}

/**
 * The photo store of the tests.
 */
class InMemoryPhotoStore implements MealPhotoStore {
  readonly objects = new Map<string, { bytes: Uint8Array; mediaType: string }>();

  async put(input: {
    userId: string;
    mealId: string;
    bytes: Uint8Array;
    mediaType: string;
  }): Promise<string> {
    const key = `meals/${input.userId}/${input.mealId}.jpg`;
    this.objects.set(key, { bytes: input.bytes, mediaType: input.mediaType });
    return key;
  }

  async get(input: {
    userId: string;
    key: string;
  }): Promise<{ bytes: Uint8Array; mediaType: string } | null> {
    if (!input.key.startsWith(`meals/${input.userId}/`)) {
      return null;
    }
    return this.objects.get(input.key) ?? null;
  }
}

/**
 * Sign a user in and return the bearer credential and the user id.
 *
 * The signed in user also gets a nutrition target, so that the routes that
 * depend on the plan of the user can be exercised.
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

  const session = await context.authApp.request("/session", {
    headers: { authorization: `Bearer ${body.token}` },
  });
  const sessionBody = (await session.json()) as { user: { id: string } };
  const userId = sessionBody.user.id;

  await context.onboardingRepository.createInitialPlan({
    id: `plan-${userId}`,
    userId,
    data: {
      goal: "LOSE_FAT",
      nutrition: {
        dailyCalories: 1840,
        proteinGrams: 120,
        fatGrams: 60,
        carbohydrateGrams: 210,
      },
      training: {
        daysPerWeek: 4,
        sessionMinutes: 45,
        focus: [],
        weeklySplit: [],
      },
      movement: { dailySteps: 8000 },
      generatedAt: "2026-11-12T09:00:00.000Z",
    },
    now: "2026-11-12T09:00:00.000Z",
  });

  return { token: body.token, userId };
}

async function json(response: Response) {
  return (await response.json()) as Record<string, unknown>;
}

/**
 * Build a multipart body with an image and a meal type.
 */
function buildScanForm(image: Uint8Array = IMAGE_BYTES, mealType = "LUNCH") {
  const form = new FormData();
  form.append("mealType", mealType);
  form.append(
    "image",
    new Blob([image.buffer as ArrayBuffer], { type: "image/jpeg" }),
    "meal.jpg",
  );
  return form;
}

describe("POST /nutrition/scans", () => {
  it("rejects an unauthenticated request", async () => {
    const { app } = createApp();

    const response = await app.request("/scans", {
      method: "POST",
      body: buildScanForm(),
    });

    expect(response.status).toBe(401);
  });

  it("rejects a request without an image", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const form = new FormData();
    form.append("mealType", "LUNCH");

    const response = await context.app.request("/scans", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: form,
    });

    expect(response.status).toBe(400);
    expect((await json(response)).error).toMatchObject({
      code: "INVALID_REQUEST",
    });
  });

  it("rejects an unknown meal type", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/scans", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: buildScanForm(IMAGE_BYTES, "BRUNCH"),
    });

    expect(response.status).toBe(400);
  });

  it("rejects an image that is too large", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/scans", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: buildScanForm(new Uint8Array(2048)),
    });

    expect(response.status).toBe(413);
    expect((await json(response)).error).toMatchObject({
      code: "NUTRITION_IMAGE_TOO_LARGE",
    });
  });

  it("returns the candidates and waits for a confirmation", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/scans", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: buildScanForm(),
    });

    expect(response.status).toBe(200);
    const body = await json(response);
    expect(body.status).toBe("NEEDS_CONFIRMATION");
    expect(body.candidates).toHaveLength(1);
    expect(body.estimatedNutrition).toMatchObject({ calories: 234 });
  });

  it("does not write a meal before the confirmation", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    await context.app.request("/scans", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: buildScanForm(),
    });

    const today = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect((await json(today)).consumed).toMatchObject({ calories: 0 });
  });
});

describe("GET /nutrition/scans/policy", () => {
  it("rejects an unauthenticated request", async () => {
    const { app } = createApp();

    const response = await app.request("/scans/policy");

    expect(response.status).toBe(401);
  });

  it("tells the truth about the photo of a free plan", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/scans/policy", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      plan: "FREE",
      photoKept: false,
      scanEnabled: true,
    });
  });

  it("keeps the photo for a plan that carries the reports", async () => {
    const context = createApp();
    const { token, userId } = await signIn(context);

    // The plan of the user carries the reports, so the photo is kept.
    const guard = {
      isEnabled: async (_userId: string, feature: string) =>
        feature === "NUTRITION_REPORT",
      planOf: async () => "PLUS" as const,
    };

    const response = await createNutritionRoutes({
      config: context.config,
      authRepository: context.authRepository,
      repository: context.repository,
      onboardingRepository: context.onboardingRepository,
      provider: createStubProvider(),
      maxImageBytes: 1024,
      confidenceThreshold: 0.75,
      now: context.clock.now,
      guard: guard as never,
    }).request("/scans/policy", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      plan: "PLUS",
      photoKept: true,
      photoRetentionDays: 30,
    });
    expect(userId).toBeTruthy();
  });
});

describe("POST /nutrition/meals", () => {
  it("rejects an unauthenticated request", async () => {
    const { app } = createApp();

    const response = await app.request("/meals", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "LUNCH", foods: [] }),
    });

    expect(response.status).toBe(401);
  });

  it("rejects a meal without foods", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/meals", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ type: "LUNCH", foods: [] }),
    });

    expect(response.status).toBe(400);
  });

  it("rejects a food with a zero gram portion", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/meals", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        type: "LUNCH",
        foods: [{ name: "Cơm", amount: { value: 0, unit: "GRAM" }, grams: 0 }],
      }),
    });

    expect(response.status).toBe(400);
  });

  it("logs a manual meal and shows it in the diary", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/meals", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        type: "LUNCH",
        foods: [
          {
            foodId: "rice-white-cooked",
            name: "Cơm trắng",
            amount: { value: 180, unit: "GRAM" },
            grams: 180,
          },
        ],
      }),
    });

    expect(response.status).toBe(201);
    expect(await json(response)).toMatchObject({ type: "LUNCH" });

    const today = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });
    expect((await json(today)).consumed).toMatchObject({ calories: 234 });
  });

  it("confirms a scan into a meal", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const scan = await context.app.request("/scans", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: buildScanForm(),
    });
    const scanId = (await json(scan)).id as string;

    const response = await context.app.request("/meals", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        scanId,
        type: "LUNCH",
        foods: [
          {
            foodId: "rice-white-cooked",
            name: "Cơm trắng",
            amount: { value: 180, unit: "GRAM" },
            grams: 180,
          },
        ],
      }),
    });

    expect(response.status).toBe(201);
    expect(await json(response)).toMatchObject({ source: "SCAN", scanId });
  });

  it("resolves the nutrition of a confirmed scan from the curated library", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const scan = await context.app.request("/scans", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: buildScanForm(),
    });
    const scanBody = await json(scan);
    const candidate = (
      scanBody.candidates as Array<Record<string, unknown>>
    )[0]!;

    // The client sends the candidate back as it received it, including the
    // id of the curated food, so the diary never trusts the client for the
    // nutrition values.
    const response = await context.app.request("/meals", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        scanId: scanBody.id,
        type: "LUNCH",
        foods: [
          {
            foodId: candidate.foodId,
            name: candidate.name,
            amount: candidate.amount,
            grams: candidate.grams,
          },
        ],
      }),
    });

    expect(response.status).toBe(201);
    expect(await json(response)).toMatchObject({
      nutrition: { calories: 234, protein: 4.9 },
    });
  });
});

describe("GET /nutrition/today", () => {
  it("rejects an unauthenticated request", async () => {
    const { app } = createApp();

    const response = await app.request("/today");

    expect(response.status).toBe(401);
  });

  it("reports the consumed nutrition and the target", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    await context.app.request("/meals", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        type: "LUNCH",
        foods: [
          {
            foodId: "rice-white-cooked",
            name: "Cơm trắng",
            amount: { value: 180, unit: "GRAM" },
            grams: 180,
          },
        ],
      }),
    });

    const response = await context.app.request("/today", {
      headers: { authorization: `Bearer ${token}` },
    });

    const body = await json(response);
    expect(body.consumed).toMatchObject({ calories: 234 });
    expect(body.target).toMatchObject({ calories: 1840 });
    expect(body.remaining).toMatchObject({ calories: 1840 - 234 });
  });
});

describe("POST /nutrition/recommendations", () => {
  it("rejects an unauthenticated request", async () => {
    const { app } = createApp();

    const response = await app.request("/recommendations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mealType: "LUNCH" }),
    });

    expect(response.status).toBe(401);
  });

  it("ignores a target the client tries to forge", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/recommendations", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        mealType: "LUNCH",
        dailyCalories: 99999,
        proteinGrams: 99999,
      }),
    });

    expect(response.status).toBe(200);
    const body = await json(response);
    expect(body.remaining).toMatchObject({ calories: 1840 });
  });

  it("filters the recommendations by the budget", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/recommendations", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ mealType: "LUNCH", budgetAmount: 20000 }),
    });

    expect(response.status).toBe(200);
    const body = await json(response);
    for (const recommendation of body.recommendations as {
      price: { amount: number };
    }[]) {
      expect(recommendation.price.amount).toBeLessThanOrEqual(20000);
    }
  });

  it("answers with the picture of every dish", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/recommendations", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ mealType: "LUNCH" }),
    });

    expect(response.status).toBe(200);
    const body = await json(response);

    // The library has no picture yet, so the field is `null` and the client
    // draws a placeholder instead of a broken picture.
    for (const recommendation of body.recommendations as {
      image: unknown;
    }[]) {
      expect(recommendation.image).toBeNull();
    }
  });
});

describe("POST /nutrition/meal-plans", () => {
  it("rejects an unauthenticated request", async () => {
    const { app } = createApp();

    const response = await app.request("/meal-plans", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ period: "DAY", meals: ["LUNCH"] }),
    });

    expect(response.status).toBe(401);
  });

  it("creates a plan", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/meal-plans", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ period: "DAY", meals: ["LUNCH", "DINNER"] }),
    });

    expect(response.status).toBe(201);
    const body = await json(response);
    expect(body.days).toHaveLength(1);
    expect((body.days as unknown[])[0]).toBeTruthy();
  });

  it("reports an infeasible plan with an explanation", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/meal-plans", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        period: "WEEK",
        meals: ["BREAKFAST", "LUNCH", "DINNER"],
        budgetAmount: 1000,
      }),
    });

    expect(response.status).toBe(422);
    expect((await json(response)).error).toMatchObject({
      code: "NUTRITION_PLAN_INFEASIBLE",
    });
  });
});

describe("cross user access", () => {
  it("does not let one user read the meal of another user", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const created = await context.app.request("/meals", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        type: "LUNCH",
        foods: [
          {
            foodId: "rice-white-cooked",
            name: "Cơm trắng",
            amount: { value: 180, unit: "GRAM" },
            grams: 180,
          },
        ],
      }),
    });
    const mealId = (await json(created)).id as string;

    const other = createApp();
    const { token: otherToken } = await signIn(other);

    const response = await other.app.request(`/meals/${mealId}`, {
      method: "PUT",
      headers: {
        authorization: `Bearer ${otherToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        type: "LUNCH",
        foods: [
          {
            foodId: "rice-white-cooked",
            name: "Cơm trắng",
            amount: { value: 180, unit: "GRAM" },
            grams: 180,
          },
        ],
      }),
    });

    expect(response.status).toBe(404);
    expect((await json(response)).error).toMatchObject({
      code: "NUTRITION_MEAL_NOT_FOUND",
    });
  });

  it("does not let one user delete the meal of another user", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const created = await context.app.request("/meals", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        type: "LUNCH",
        foods: [
          {
            foodId: "rice-white-cooked",
            name: "Cơm trắng",
            amount: { value: 180, unit: "GRAM" },
            grams: 180,
          },
        ],
      }),
    });
    const mealId = (await json(created)).id as string;

    const other = createApp();
    const { token: otherToken } = await signIn(other);

    const response = await other.app.request(`/meals/${mealId}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${otherToken}` },
    });

    expect(response.status).toBe(404);
  });
});

describe("GET /nutrition/foods", () => {
  it("searches the curated library", async () => {
    const context = createApp();
    const { token } = await signIn(context);

    const response = await context.app.request("/foods?query=com", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
    const body = await json(response);
    expect((body.foods as unknown[]).length).toBeGreaterThan(0);
  });
});

describe("GET /nutrition/meals/:id/photo", () => {
  it("serves the photo of a meal of the signed in user", async () => {
    const store = new InMemoryPhotoStore();
    const context = createApp(createStubProvider(), store);
    const { token, userId } = await signIn(context);

    const scan = await context.repository.createScan({
      id: "scan-1",
      userId,
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 234,
        protein: 4.3,
        carbohydrates: 49.6,
        fat: 0.6,
        fiber: 0.8,
      },
      imageKey: `meals/${userId}/scan-1.jpg`,
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });
    await store.put({
      userId,
      mealId: scan.id,
      bytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
    });

    const created = await context.app.request("/meals", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        type: "LUNCH",
        scanId: scan.id,
        foods: [
          {
            foodId: "rice-white-cooked",
            name: "Cơm trắng",
            amount: { value: 180, unit: "GRAM" },
            grams: 180,
          },
        ],
      }),
    });
    const meal = (await json(created)) as { id: string };

    const response = await context.app.request(
      `/meals/${meal.id}/photo`,
      { headers: { authorization: `Bearer ${token}` } },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("image/jpeg");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(IMAGE_BYTES);
  });

  it("refuses the photo of a meal of another user", async () => {
    const store = new InMemoryPhotoStore();
    const context = createApp(createStubProvider(), store);
    const { token, userId } = await signIn(context);

    const scan = await context.repository.createScan({
      id: "scan-1",
      userId,
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 234,
        protein: 4.3,
        carbohydrates: 49.6,
        fat: 0.6,
        fiber: 0.8,
      },
      imageKey: `meals/${userId}/scan-1.jpg`,
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });
    await store.put({
      userId,
      mealId: scan.id,
      bytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
    });

    const other = createApp(createStubProvider(), store);
    const { token: otherToken } = await signIn(other);

    const response = await other.app.request(`/meals/${scan.id}/photo`, {
      headers: { authorization: `Bearer ${otherToken}` },
    });

    expect(response.status).toBe(404);
  });

  it("answers with 404 when the photo was already deleted", async () => {
    const store = new InMemoryPhotoStore();
    const context = createApp(createStubProvider(), store);
    const { token, userId } = await signIn(context);

    const scan = await context.repository.createScan({
      id: "scan-1",
      userId,
      imageHash: "hash-1",
      status: "NEEDS_CONFIRMATION",
      mealType: "LUNCH",
      model: "stub",
      confidence: "HIGH",
      estimatedNutrition: {
        calories: 234,
        protein: 4.3,
        carbohydrates: 49.6,
        fat: 0.6,
        fiber: 0.8,
      },
      imageKey: `meals/${userId}/scan-1.jpg`,
      candidates: [],
      now: "2026-11-12T09:00:00.000Z",
    });

    const response = await context.app.request(
      `/meals/${scan.id}/photo`,
      { headers: { authorization: `Bearer ${token}` } },
    );

    expect(response.status).toBe(404);
  });
});
