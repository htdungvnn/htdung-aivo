import { describe, expect, it } from "vitest";

import type { ScheduleItem } from "@aivo/types";

import {
  exerciseNameKey,
  itemCaloriesBurned,
  itemMealSuggestion,
  itemSession,
  skipChangesDay,
} from "./view-model";

function item(overrides: Partial<ScheduleItem> = {}): ScheduleItem {
  return {
    id: "item-1",
    userId: "user-1",
    date: "2026-11-18",
    type: "WORKOUT",
    titleKey: "schedule.item.workout",
    title: "Training session",
    description: null,
    startTime: "18:30",
    endTime: "19:15",
    durationMinutes: 45,
    priority: "HIGH",
    status: "PLANNED",
    source: "AI",
    relatedEntityId: null,
    isLocked: false,
    reason: "PREFERRED_WINDOW",
    explanation: null,
    metadata: null,
    createdAt: "2026-11-18T00:00:00.000Z",
    updatedAt: "2026-11-18T00:00:00.000Z",
    ...overrides,
  };
}

const session = {
  focus: "LOWER_BODY",
  recovery: "GOOD",
  warmUp: { activity: "STRETCHING", minutes: 5, met: 2.3 },
  exercises: [
    { exerciseId: "SQUAT", sets: 3, reps: 12, holdSeconds: null, minutes: 20, met: 5 },
    { exerciseId: "PLANK", sets: 3, reps: null, holdSeconds: 40, minutes: 20, met: 3 },
  ],
};

describe("the session of a workout", () => {
  it("reads the warm-up and the exercises the engine wrote", () => {
    const view = itemSession(item({ metadata: { session } }));

    expect(view?.warmUpMinutes).toBe(5);
    expect(view?.exercises.map((block) => block.exerciseId)).toEqual(["SQUAT", "PLANK"]);
    expect(view?.exercises[1]).toMatchObject({ reps: null, holdSeconds: 40 });
  });

  it("shows no list for an activity that is not a workout", () => {
    expect(itemSession(item({ type: "RECOVERY", metadata: { session } }))).toBeNull();
  });

  it("shows no list for a shape it does not know", () => {
    expect(itemSession(item({ metadata: { session: { exercises: "nope" } } }))).toBeNull();
    expect(itemSession(item({ metadata: { session: { exercises: [{ x: 1 }] } } }))).toBeNull();
  });
});

describe("the calories of an activity", () => {
  it("reads the estimate of the engine", () => {
    expect(itemCaloriesBurned(item({ metadata: { caloriesBurned: 180 } }))).toBe(180);
  });

  it("is missing when the engine did not know it", () => {
    expect(itemCaloriesBurned(item({ metadata: { caloriesBurned: null } }))).toBeNull();
    expect(itemCaloriesBurned(item())).toBeNull();
  });
});

describe("the dish of a meal", () => {
  const suggestion = {
    mealId: "ai-meal:1",
    name: "Gỏi cuốn",
    calories: 420,
    protein: 28,
    source: "AI_ESTIMATED",
  };

  it("reads the dish the engine suggested and marks an estimate", () => {
    expect(itemMealSuggestion(item({ type: "MEAL", metadata: { suggestion } }))).toEqual({
      mealId: "ai-meal:1",
      name: "Gỏi cuốn",
      calories: 420,
      protein: 28,
      isEstimate: true,
    });
  });

  it("shows no dish for another activity or a shape it does not know", () => {
    expect(itemMealSuggestion(item({ metadata: { suggestion } }))).toBeNull();
    expect(
      itemMealSuggestion(item({ type: "MEAL", metadata: { suggestion: { name: 1 } } })),
    ).toBeNull();
  });
});

describe("the helpers of the schedule screen", () => {
  it("names an exercise with the copy of the coach", () => {
    expect(exerciseNameKey("SQUAT")).toBe("coach.exercise.SQUAT.name");
  });

  it("reads the day again only when a tired or sore user skips a workout", () => {
    expect(skipChangesDay(item(), "TIRED")).toBe(true);
    expect(skipChangesDay(item(), "SORE")).toBe(true);
    expect(skipChangesDay(item(), "BUSY")).toBe(false);
    expect(skipChangesDay(item({ type: "MEAL" }), "TIRED")).toBe(false);
  });
});
