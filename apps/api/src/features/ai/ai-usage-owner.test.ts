import { describe, expect, it } from "vitest";

import { CloudflareCoachChatAiProvider } from "../coach/chat.ai.provider";
import { CloudflareNutritionVisionProvider } from "../nutrition/scan/cloudflare-vision.provider";
import { CloudflareFoodNutritionEstimator } from "../nutrition/scan/food-estimate.provider";
import { CloudflareScheduleMealAiProvider } from "../schedule/schedule-meal.ai.provider";
import { CloudflareScheduleAiProvider } from "../schedule/schedule.ai.provider";
import type { AiModelRouter, AiRouterRequest, AiRouterResult } from "./ai.router";

/**
 * Every provider names the owner of its request, so the usage of a model is
 * attributed to the user who caused it.
 */

function captureRouter() {
  const requests: AiRouterRequest<unknown>[] = [];

  const router: AiModelRouter = {
    async run<T>(request: AiRouterRequest<T>): Promise<AiRouterResult<T>> {
      requests.push(request as AiRouterRequest<unknown>);

      return {
        success: false,
        data: null,
        text: null,
        model: null,
        tier: null,
        attempts: 0,
        fallbackUsed: false,
        estimatedCost: 0,
        actualCost: null,
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: 0,
        degraded: false,
        failureReason: "PROVIDER_ERROR",
      };
    },
  };

  return { router, requests };
}

async function settle(task: () => Promise<unknown>): Promise<void> {
  try {
    await task();
  } catch {
    // The failure of the fake router is not the subject of these tests.
  }
}

describe("the owner of an AI request", () => {
  it("is sent by the notes of the schedule", async () => {
    const { router, requests } = captureRouter();

    await settle(() =>
      new CloudflareScheduleAiProvider(router).explainDay(
        {
          date: "2026-11-17",
          items: [
            {
              id: "item-1",
              type: "WORKOUT",
              startTime: "18:00",
              durationMinutes: 30,
              reason: "PLAN",
            },
          ],
          meals: [],
          recovery: "MEDIUM",
          workoutsPerWeek: 3,
          preferredWorkoutTime: "EVENING",
          locale: "vi",
        } as never,
        "user-1",
      ),
    );

    expect(requests[0]?.userId).toBe("user-1");
  });

  it("is sent by a new dish of the schedule", async () => {
    const { router, requests } = captureRouter();

    await settle(() =>
      new CloudflareScheduleMealAiProvider(router).newMeal({
        slot: "LUNCH",
        targetCalories: 600,
        targetProteinGrams: 30,
        avoid: [],
        restrictions: [],
        locale: "vi",
        userId: "user-1",
      }),
    );

    expect(requests[0]?.userId).toBe("user-1");
  });

  it("is sent by the chat of the coach", async () => {
    const { router, requests } = captureRouter();

    await settle(() =>
      new CloudflareCoachChatAiProvider(router).answer({
        question: "Hôm nay ăn gì?",
        history: [],
        context: { locale: "vi" } as never,
        userId: "user-1",
      }),
    );

    expect(requests[0]?.userId).toBe("user-1");
  });

  it("is sent by the vision of a scan", async () => {
    const { router, requests } = captureRouter();

    await settle(() =>
      new CloudflareNutritionVisionProvider(router, {
        visionConfidenceThreshold: 0.5,
      } as never).analyzeFoodImage(
        { imageBase64: "data:image/jpeg;base64,AAAA", mediaType: "image/jpeg" },
        "user-1",
      ),
    );

    expect(requests[0]?.userId).toBe("user-1");
  });

  it("is sent by the estimate of an unknown food", async () => {
    const { router, requests } = captureRouter();

    await settle(() =>
      new CloudflareFoodNutritionEstimator(router).estimate(
        [{ name: "banh xeo", localName: "bánh xèo" }],
        "user-1",
      ),
    );

    expect(requests[0]?.userId).toBe("user-1");
  });
});
