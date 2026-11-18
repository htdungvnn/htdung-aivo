import { describe, expect, it } from "vitest";

import {
  createMemoryBodyRepository,
  createMemoryCoachChatRepository,
  createMemoryCoachRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
} from "../../../test/fakes/memory";
import type { CoachChatRepository } from "../../db/types";
import type { FeatureGuard } from "../billing/billing.guard";
import { subscriptionErrors } from "../billing/billing.errors";
import type { CoachChatAiProvider } from "./chat.ai.provider";
import { CoachChatContextBuilder } from "./chat.context";
import { CoachChatService } from "./chat.service";

function setup(options: {
  aiProvider: CoachChatAiProvider;
  guard?: FeatureGuard;
  repository?: CoachChatRepository;
}) {
  let builds = 0;
  const contextBuilder = new CoachChatContextBuilder({
    bodyRepository: createMemoryBodyRepository(),
    coachRepository: createMemoryCoachRepository(),
    nutritionRepository: createMemoryNutritionRepository(),
    onboardingRepository: createMemoryOnboardingRepository(),
    now: () => new Date("2026-11-18T05:00:00.000Z"),
  });
  const build = contextBuilder.build.bind(contextBuilder);
  contextBuilder.build = async (...args) => {
    builds += 1;
    return build(...args);
  };

  let id = 0;
  const service = new CoachChatService({
    repository: options.repository ?? createMemoryCoachChatRepository(),
    contextBuilder,
    aiProvider: options.aiProvider,
    now: () => new Date("2026-11-18T05:00:00.000Z"),
    generateId: () => `id-${(id += 1)}`,
    ...(options.guard ? { guard: options.guard } : {}),
  });

  return { service, builds: () => builds };
}

function recordingGuard(events: string[]): FeatureGuard {
  return {
    reserve: async (_userId: string, feature: string) => ({
      feature,
      commit: async () => {
        events.push("commit");
      },
      release: async () => {
        events.push("release");
      },
    }),
  } as unknown as FeatureGuard;
}

describe("the chat of the coach", () => {
  it("gives the unit back when the model answers nothing", async () => {
    const events: string[] = [];
    const { service } = setup({
      aiProvider: { answer: async () => null },
      guard: recordingGuard(events),
    });

    const response = await service.ask({
      userId: "user-1",
      message: "Hôm nay ăn gì?",
      locale: "vi",
    });

    expect(response.aiUnavailable).toBe(true);
    expect(events).toEqual(["release"]);
  });

  it("commits the unit of an answer", async () => {
    const events: string[] = [];
    const { service } = setup({
      aiProvider: {
        answer: async () => ({ content: "Ăn nhiều rau.", action: "none" }),
      },
      guard: recordingGuard(events),
    });

    await service.ask({ userId: "user-1", message: "Hôm nay ăn gì?", locale: "vi" });

    expect(events).toEqual(["commit"]);
  });

  it("never reads the context of a request the quota refuses", async () => {
    const guard = {
      reserve: async () => {
        throw subscriptionErrors.quotaExceeded("AI_COACH");
      },
    } as unknown as FeatureGuard;
    const { service, builds } = setup({
      aiProvider: { answer: async () => null },
      guard,
    });

    await expect(
      service.ask({ userId: "user-1", message: "Xin chào", locale: "vi" }),
    ).rejects.toThrow();
    expect(builds()).toBe(0);
  });

  it("reads only the turns the prompt carries", async () => {
    const base = createMemoryCoachChatRepository();
    const limits: (number | null)[] = [];
    const repository: CoachChatRepository = {
      ...base,
      listMessages: async (userId, conversationId, limit) => {
        limits.push(limit);
        return base.listMessages(userId, conversationId, limit);
      },
    };
    const { service } = setup({
      aiProvider: { answer: async () => null },
      repository,
    });

    await service.ask({ userId: "user-1", message: "Xin chào", locale: "vi" });

    expect(limits).toEqual([7]);
  });
});
