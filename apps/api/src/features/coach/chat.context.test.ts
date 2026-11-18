import { describe, expect, it } from "vitest";

import {
  createMemoryBodyRepository,
  createMemoryCoachRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
} from "../../../test/fakes/memory";
import type { NutritionRepository } from "../../db/types";
import { chatTopics, CoachChatContextBuilder } from "./chat.context";

const NOW = new Date("2026-11-18T05:00:00.000Z");

function nutrition(calories: number, protein: number) {
  return { calories, protein, carbs: 0, fat: 0, fiber: 0 } as never;
}

function setup() {
  const bodyRepository = createMemoryBodyRepository();
  const coachRepository = createMemoryCoachRepository();
  const nutritionRepository = createMemoryNutritionRepository();
  const onboardingRepository = createMemoryOnboardingRepository();

  const builder = new CoachChatContextBuilder({
    bodyRepository,
    coachRepository,
    nutritionRepository,
    onboardingRepository,
    now: () => NOW,
  });

  return { builder, bodyRepository, coachRepository, nutritionRepository };
}

describe("the topics of a question", () => {
  it.each([
    ["Hôm nay mình nên ăn gì?", ["FOOD"]],
    ["Bữa tối bao nhiêu calo là đủ?", ["FOOD"]],
    ["How much protein do I need?", ["FOOD"]],
    ["Hôm nay có nên tập chân không?", ["TRAINING"]],
    ["Tôi mệt, có nên nghỉ không?", ["TRAINING"]],
    ["Cân nặng của tôi giảm chưa?", ["BODY"]],
    ["Ăn gì sau khi tập?", ["FOOD", "TRAINING"]],
  ])("reads %s as %j", (question, topics) => {
    expect(chatTopics(question)).toEqual(topics);
  });

  it("reads every topic of a question it cannot place", () => {
    expect(chatTopics("Xin chào AIVO")).toEqual(["FOOD", "TRAINING", "BODY"]);
  });
});

describe("the context of the chat", () => {
  it("reads only the data of the topics of the question", async () => {
    const calls: string[] = [];
    const nutritionRepository = createMemoryNutritionRepository();
    const coachRepository = createMemoryCoachRepository();
    const bodyRepository = createMemoryBodyRepository();

    const builder = new CoachChatContextBuilder({
      bodyRepository: {
        ...bodyRepository,
        findLatestMeasurement: async (userId) => {
          calls.push("weight");
          return bodyRepository.findLatestMeasurement(userId);
        },
      },
      coachRepository: {
        ...coachRepository,
        listSessions: async (userId, from, to) => {
          calls.push("sessions");
          return coachRepository.listSessions(userId, from, to);
        },
      },
      nutritionRepository: {
        ...nutritionRepository,
        listMealsBetween: async (userId, from, to) => {
          calls.push("meals");
          return nutritionRepository.listMealsBetween(userId, from, to);
        },
      },
      onboardingRepository: createMemoryOnboardingRepository(),
      now: () => NOW,
    });

    const context = await builder.build("user-1", "vi", "Hôm nay mình nên ăn gì?");

    expect(calls).toEqual(["meals"]);
    expect(context.sessionsLastWeek).toBeNull();
    expect(context.weightKg).toBeNull();
  });

  it("uses the most recent weight, never the first one", async () => {
    const { builder, bodyRepository } = setup();

    for (const [measuredAt, weightKg] of [
      ["2026-09-01T00:00:00.000Z", 80],
      ["2026-11-17T00:00:00.000Z", 74.5],
      ["2026-10-01T00:00:00.000Z", 77],
    ] as const) {
      await bodyRepository.createMeasurement({
        id: measuredAt,
        userId: "user-1",
        weightKg,
        bodyFatPercent: null,
        waistCm: null,
        measuredAt,
        now: measuredAt,
      });
    }

    const context = await builder.build("user-1", "vi");

    expect(context.weightKg).toBe(74.5);
  });

  it("reads only the meals of today and counts them", async () => {
    const { builder, nutritionRepository } = setup();
    const calls: string[] = [];

    const tracked: NutritionRepository = {
      ...nutritionRepository,
      listMealsByUser: async (userId) => {
        calls.push("all");
        return nutritionRepository.listMealsByUser(userId);
      },
      listMealsBetween: async (userId, from, to) => {
        calls.push(`between:${from}:${to}`);
        return nutritionRepository.listMealsBetween(userId, from, to);
      },
    };

    for (const [id, consumedAt, calories] of [
      ["m1", "2026-11-18T01:00:00.000Z", 500],
      ["m2", "2026-11-18T04:00:00.000Z", 700],
      ["m3", "2026-11-17T12:00:00.000Z", 900],
    ] as const) {
      await nutritionRepository.saveMeal({
        id,
        userId: "user-1",
        type: "LUNCH",
        consumedAt,
        source: "MANUAL",
        scanId: null,
        nutrition: nutrition(calories, 30),
        foods: [],
        now: consumedAt,
      } as never);
    }

    const builderWithTracking = new CoachChatContextBuilder({
      bodyRepository: createMemoryBodyRepository(),
      coachRepository: createMemoryCoachRepository(),
      nutritionRepository: tracked,
      onboardingRepository: createMemoryOnboardingRepository(),
      now: () => NOW,
    });

    const context = await builderWithTracking.build("user-1", "vi");

    expect(context.consumedCalories).toBe(1200);
    expect(context.consumedProteinGrams).toBe(60);
    expect(calls).toEqual([
      "between:2026-11-18T00:00:00.000Z:2026-11-18T23:59:59.999Z",
    ]);
    // The default builder is still usable.
    expect((await builder.build("user-1", "vi")).consumedCalories).toBe(1200);
  });
});
