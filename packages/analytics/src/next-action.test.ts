import { describe, expect, it } from "vitest";

import type { DailyMission, ScheduleItem } from "@aivo/types";

import {
  buildNextAction,
  NEXT_ACTION_PATHS,
  type NextActionInput,
} from "./next-action";

function mission(overrides: Partial<DailyMission> = {}): DailyMission {
  return {
    id: "mission-1",
    date: "2026-11-24",
    kind: "MORNING_CHECK_IN",
    type: "HABIT",
    target: 1,
    currentValue: 0,
    unit: "COUNT",
    difficulty: "EASY",
    xpReward: 10,
    status: "PENDING",
    source: "SYSTEM",
    manual: true,
    completedAt: null,
    ...overrides,
  };
}

function scheduleItem(
  overrides: Partial<ScheduleItem> = {},
): ScheduleItem {
  return {
    id: "item-1",
    userId: "user-1",
    date: "2026-11-24",
    type: "MEAL",
    titleKey: null,
    title: "Lunch",
    description: null,
    startTime: "12:00",
    endTime: "12:30",
    durationMinutes: 30,
    priority: "NORMAL",
    status: "PLANNED",
    source: "USER",
    relatedEntityId: null,
    isLocked: false,
    reason: null,
    explanation: null,
    metadata: null,
    createdAt: "2026-11-24T00:00:00.000Z",
    updatedAt: "2026-11-24T00:00:00.000Z",
    ...overrides,
  };
}

function input(overrides: Partial<NextActionInput> = {}): NextActionInput {
  return {
    missions: [],
    scheduleItems: [],
    loggedMealCount: 0,
    proteinRemainingGrams: null,
    ...overrides,
  };
}

describe("buildNextAction", () => {
  it("returns null when the day carries no plan at all", () => {
    expect(buildNextAction(input())).toBeNull();
  });

  it("proposes the first open mission of the day", () => {
    const action = buildNextAction(
      input({
        missions: [
          mission({ id: "m1", kind: "MORNING_CHECK_IN" }),
          mission({ id: "m2", kind: "LOG_LUNCH", type: "NUTRITION" }),
        ],
      }),
    );

    expect(action?.kind).toBe("complete_mission");
    expect(action?.targetId).toBe("m1");
    expect(action?.href).toBe(NEXT_ACTION_PATHS.missions);
  });

  it("skips a mission that is already done", () => {
    const action = buildNextAction(
      input({
        missions: [
          mission({ id: "m1", status: "COMPLETED" }),
          mission({ id: "m2", kind: "LOG_LUNCH", type: "NUTRITION" }),
        ],
      }),
    );

    expect(action?.kind).toBe("log_meal");
    expect(action?.targetId).toBe("m2");
  });

  it("opens the diary when the open mission is about eating", () => {
    const action = buildNextAction(
      input({
        missions: [mission({ kind: "LOG_LUNCH", type: "NUTRITION" })],
      }),
    );

    expect(action?.kind).toBe("log_meal");
    expect(action?.href).toBe(NEXT_ACTION_PATHS.nutrition);
  });

  it("opens the profile when the open mission asks for the weight", () => {
    const action = buildNextAction(
      input({
        missions: [mission({ kind: "RECORD_WEIGHT", type: "HABIT" })],
      }),
    );

    expect(action?.kind).toBe("log_weight");
    expect(action?.href).toBe(NEXT_ACTION_PATHS.profile);
  });

  it("carries the length of the session when the schedule holds the workout", () => {
    const action = buildNextAction(
      input({
        missions: [mission({ kind: "WORKOUT_COMPLETE", type: "WORKOUT" })],
        scheduleItems: [
          scheduleItem({ type: "WORKOUT", durationMinutes: 45 }),
        ],
      }),
    );

    expect(action?.kind).toBe("start_workout");
    expect(action?.href).toBe(NEXT_ACTION_PATHS.workout);
    expect(action?.values).toEqual({ current: 45, unit: "minutes" });
  });

  it("proposes the workout of the schedule when every mission is done", () => {
    const action = buildNextAction(
      input({
        missions: [mission({ status: "COMPLETED" })],
        scheduleItems: [
          scheduleItem({ type: "WORKOUT", durationMinutes: 30 }),
        ],
      }),
    );

    expect(action?.kind).toBe("start_workout");
    expect(action?.values.current).toBe(30);
  });

  it("ignores a workout that was already skipped", () => {
    const action = buildNextAction(
      input({
        scheduleItems: [
          scheduleItem({ type: "WORKOUT", status: "SKIPPED" }),
        ],
        loggedMealCount: 2,
      }),
    );

    expect(action?.kind).toBe("ask_coach");
  });

  it("proposes a meal when the day carries no meal at all", () => {
    const action = buildNextAction(
      input({
        scheduleItems: [scheduleItem({ type: "WALK" })],
        loggedMealCount: 0,
      }),
    );

    expect(action?.kind).toBe("log_meal");
    expect(action?.href).toBe(NEXT_ACTION_PATHS.nutrition);
  });

  it("celebrates the day when every mission is done", () => {
    const action = buildNextAction(
      input({
        missions: [mission({ status: "COMPLETED" })],
        scheduleItems: [scheduleItem({ status: "COMPLETED" })],
      }),
    );

    expect(action?.kind).toBe("day_complete");
  });

  it("does not celebrate a day that never had a goal", () => {
    const action = buildNextAction(
      input({
        scheduleItems: [scheduleItem({ status: "COMPLETED" })],
        loggedMealCount: 2,
      }),
    );

    expect(action?.kind).toBe("ask_coach");
  });

  it("proposes the protein when the gap is real and the user already ate", () => {
    const action = buildNextAction(
      input({
        scheduleItems: [scheduleItem({ status: "COMPLETED" })],
        loggedMealCount: 3,
        proteinRemainingGrams: 45,
      }),
    );

    expect(action?.kind).toBe("add_protein");
    expect(action?.href).toBe(NEXT_ACTION_PATHS.nutritionLog);
    expect(action?.values.current).toBe(45);
  });

  it("does not propose the protein before the first meal", () => {
    const action = buildNextAction(
      input({
        scheduleItems: [scheduleItem({ status: "COMPLETED" })],
        loggedMealCount: 0,
        proteinRemainingGrams: 45,
      }),
    );

    expect(action?.kind).toBe("log_meal");
  });

  it("falls back to the coach when nothing else is left", () => {
    const action = buildNextAction(
      input({
        scheduleItems: [scheduleItem({ status: "COMPLETED" })],
        loggedMealCount: 2,
      }),
    );

    expect(action?.kind).toBe("ask_coach");
    expect(action?.href).toBe(NEXT_ACTION_PATHS.coach);
  });

  it("carries the numbers the action is based on", () => {
    const action = buildNextAction(
      input({
        missions: [
          mission({
            kind: "PROTEIN_TARGET",
            type: "NUTRITION",
            target: 120,
            currentValue: 45,
            unit: "GRAMS",
          }),
        ],
      }),
    );

    expect(action?.values).toEqual({
      current: 45,
      target: 120,
      unit: "GRAMS",
    });
  });
});
