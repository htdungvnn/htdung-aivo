import { describe, expect, it } from "vitest";

import type { SchedulePreferences } from "@aivo/types";

import {
  buildDayPlan,
  detectConflicts,
  distributeTrainingDays,
  findAvailableSlot,
  formatScheduleTime,
  parseScheduleTime,
  preferredWindow,
  resolveConflicts,
  scheduleItemId,
  settleMissedItems,
  summarizeScheduleDay,
  summarizeScheduleWeek,
  weekdayOf,
  weekDays,
  type ScheduleDayInput,
  type SchedulePlanItem,
} from "./schedule";
/**
 * The preferences of a user who is free in the evening.
 */
function preferences(
  overrides: Partial<SchedulePreferences> = {},
): SchedulePreferences {
  return {
    availability: [
      [{ start: "18:00", end: "21:00" }],
      [{ start: "18:30", end: "21:00" }],
      [{ start: "18:00", end: "21:00" }],
      [],
      [{ start: "18:00", end: "22:00" }],
      [{ start: "08:00", end: "12:00" }],
      [{ start: "09:00", end: "11:00" }],
    ],
    preferredWorkoutTime: "EVENING",
    workoutDurationMinutes: 45,
    workoutsPerWeek: 4,
    preferredRestDay: 3,
    wakeUpTime: "07:00",
    sleepTime: "23:00",
    mealTimes: {
      breakfast: "07:30",
      lunch: "12:30",
      dinner: "20:00",
    },
    timezone: "Asia/Ho_Chi_Minh",
    ...overrides,
  };
}

/**
 * The inputs of a day.
 */
function dayInput(
  overrides: Partial<ScheduleDayInput> = {},
): ScheduleDayInput {
  return {
    userId: "user-1",
    date: "2026-11-16",
    weekday: 0,
    preferences: preferences(),
    trainingDays: [0, 1, 2, 4],
    recovery: "GOOD",
    existingItems: [],
    ...overrides,
  };
}

describe("the time helpers of the schedule", () => {
  it("parses a time of the day", () => {
    expect(parseScheduleTime("07:05")).toBe(425);
    expect(parseScheduleTime("23:59")).toBe(1_439);
  });

  it("rejects a malformed time", () => {
    expect(parseScheduleTime("7:05")).toBeNull();
    expect(parseScheduleTime("24:00")).toBeNull();
    expect(parseScheduleTime("12:60")).toBeNull();
  });

  it("formats the minutes since midnight", () => {
    expect(formatScheduleTime(425)).toBe("07:05");
    expect(formatScheduleTime(0)).toBe("00:00");
  });
});

describe("the distribution of the training days", () => {
  it("spreads the training days over the free days", () => {
    const result = distributeTrainingDays({
      from: "2026-11-16",
      preferences: preferences(),
      workoutsPerWeek: 4,
    });

    // The days are spread over the week: Monday, Wednesday, Friday and
    // Saturday. Thursday is the rest day and Sunday is too short for a
    // session the user does not want on a Sunday.
    expect(result.trainingDays).toEqual([0, 2, 4, 5]);
  });

  it("never trains on the preferred rest day", () => {
    const result = distributeTrainingDays({
      from: "2026-11-16",
      preferences: preferences({ preferredRestDay: 0 }),
      workoutsPerWeek: 4,
    });

    expect(result.trainingDays).not.toContain(0);
  });

  it("rests every day when no session is planned", () => {
    const result = distributeTrainingDays({
      from: "2026-11-16",
      preferences: preferences(),
      workoutsPerWeek: 0,
    });

    expect(result.trainingDays).toEqual([]);
    expect(result.restDays).toHaveLength(7);
  });
});

describe("the preferred window", () => {
  it("picks the window closest to the preferred time", () => {
    const window = preferredWindow(
      [
        { start: "07:00", end: "09:00" },
        { start: "18:00", end: "20:00" },
      ],
      "EVENING",
    );

    expect(window).toEqual({ start: "18:00", end: "20:00" });
  });

  it("returns nothing when the user declared no window", () => {
    expect(preferredWindow([], "EVENING")).toBeNull();
  });
});

describe("the search of a free slot", () => {
  it("finds the start of a window when it is free", () => {
    const slot = findAvailableSlot([{ start: "18:00", end: "21:00" }], 45);

    expect(slot).toEqual({ start: "18:00", end: "18:45" });
  });

  it("jumps over a busy moment", () => {
    const slot = findAvailableSlot(
      [{ start: "18:00", end: "21:00" }],
      45,
      [{ start: "18:30", end: "19:30" }],
    );

    expect(slot).toEqual({ start: "19:30", end: "20:15" });
  });

  it("returns nothing when the window is too short", () => {
    expect(
      findAvailableSlot([{ start: "18:00", end: "18:30" }], 45),
    ).toBeNull();
  });
});

describe("the plan of a day", () => {
  it("places the meals at the times of the user", () => {
    const items = buildDayPlan(dayInput());

    const lunch = items.find((item) => item.id.endsWith("MEAL_LUNCH"));

    expect(lunch?.startTime).toBe("12:30");
  });

  it("places the workout in the evening window of a training day", () => {
    const items = buildDayPlan(dayInput());

    const workout = items.find((item) => item.type === "WORKOUT");

    expect(workout?.startTime).toBe("18:00");
    expect(workout?.endTime).toBe("18:45");
    expect(workout?.reason).toBe("PREFERRED_WINDOW");
  });

  it("shortens the workout when the recovery is low", () => {
    const items = buildDayPlan(dayInput({ recovery: "LOW" }));

    const workout = items.find((item) => item.type === "WORKOUT");

    expect(workout?.durationMinutes).toBe(22);
    expect(workout?.reason).toBe("RECOVERY_ADJUSTED");
  });

  it("places a recovery activity on a day the user does not train on", () => {
    const items = buildDayPlan(
      dayInput({ weekday: 3, trainingDays: [0, 1, 2, 4] }),
    );

    expect(items.some((item) => item.type === "RECOVERY")).toBe(true);
    expect(items.some((item) => item.type === "WORKOUT")).toBe(false);
  });

  it("plans no workout on a day without a free window", () => {
    const items = buildDayPlan(
      dayInput({
        weekday: 3,
        preferences: preferences({
          availability: preferences().availability.map((windows, index) =>
            index === 3 ? [] : windows,
          ),
        }),
        trainingDays: [3],
      }),
    );

    expect(items.some((item) => item.type === "WORKOUT")).toBe(false);
  });

  it("never overlaps an activity the user locked", () => {
    const locked: SchedulePlanItem = {
      id: "locked-1",
      date: "2026-11-16",
      type: "OTHER",
      titleKey: "schedule.item.other",
      title: "Gym",
      description: null,
      startTime: "18:00",
      endTime: "19:00",
      durationMinutes: 60,
      priority: "CRITICAL",
      status: "PLANNED",
      source: "USER",
      relatedEntityId: null,
      isLocked: true,
      reason: null,
      metadata: null,
    };

    const items = buildDayPlan(dayInput({ existingItems: [locked] }));

    const workout = items.find((item) => item.type === "WORKOUT");

    expect(workout?.startTime).toBe("19:00");
  });

  it("always plans the sleep target", () => {
    const items = buildDayPlan(dayInput());

    const sleep = items.find((item) => item.type === "SLEEP");

    expect(sleep?.startTime).toBe("23:00");
  });

  it("produces the same plan for the same day", () => {
    const first = buildDayPlan(dayInput());
    const second = buildDayPlan(dayInput());

    expect(first.map((item) => item.id)).toEqual(
      second.map((item) => item.id),
    );
  });
});

describe("the conflicts of a day", () => {
  it("detects the overlap of two activities", () => {
    const conflicts = detectConflicts([
      {
        id: "a",
        date: "2026-11-16",
        type: "WORKOUT",
        titleKey: "schedule.item.workout",
        title: "Workout",
        description: null,
        startTime: "18:00",
        endTime: "19:00",
        durationMinutes: 60,
        priority: "HIGH",
        status: "PLANNED",
        source: "AI",
        relatedEntityId: null,
        isLocked: false,
        reason: null,
        metadata: null,
      },
      {
        id: "b",
        date: "2026-11-16",
        type: "OTHER",
        titleKey: "schedule.item.other",
        title: "Meeting",
        description: null,
        startTime: "18:30",
        endTime: "19:30",
        durationMinutes: 60,
        priority: "NORMAL",
        status: "PLANNED",
        source: "USER",
        relatedEntityId: null,
        isLocked: false,
        reason: null,
        metadata: null,
      },
    ]);

    expect(conflicts).toEqual([
      {
        firstItemId: "a",
        secondItemId: "b",
        startTime: "18:30",
        endTime: "19:00",
      },
    ]);
  });

  it("detects no conflict between two activities that do not overlap", () => {
    const items = buildDayPlan(dayInput());

    expect(detectConflicts(items)).toEqual([]);
  });
});

describe("the settlement of a day", () => {
  it("marks the activity of a moment that passed as missed", () => {
    const items = buildDayPlan(dayInput());

    const result = settleMissedItems(items, "23:59");

    expect(result.missed).toBeGreaterThan(0);
    expect(
      result.items.find((item) => item.type === "SLEEP")?.status,
    ).toBe("PLANNED");
  });

  it("never settles a locked activity", () => {
    const locked: SchedulePlanItem = {
      id: "locked-1",
      date: "2026-11-16",
      type: "OTHER",
      titleKey: "schedule.item.other",
      title: "Gym",
      description: null,
      startTime: "08:00",
      endTime: "09:00",
      durationMinutes: 60,
      priority: "CRITICAL",
      status: "PLANNED",
      source: "USER",
      relatedEntityId: null,
      isLocked: true,
      reason: null,
      metadata: null,
    };

    const result = settleMissedItems([locked], "23:59");

    expect(result.missed).toBe(0);
    expect(result.items[0]?.status).toBe("PLANNED");
  });
});

describe("the summary of a day", () => {
  it("counts the activities of the day", () => {
    const items = buildDayPlan(dayInput());

    const summary = summarizeScheduleDay(items);

    expect(summary.totalItems).toBe(items.length);
    expect(summary.completedItems).toBe(0);
    expect(summary.workoutMinutes).toBe(45);
  });
});

describe("the helpers of the days", () => {
  it("reads the weekday of a day, from Monday to Sunday", () => {
    expect(weekdayOf("2026-11-16")).toBe(0);
    expect(weekdayOf("2026-11-22")).toBe(6);
  });

  it("enumerates the seven days of a week", () => {
    expect(weekDays("2026-11-16")).toEqual([
      "2026-11-16",
      "2026-11-17",
      "2026-11-18",
      "2026-11-19",
      "2026-11-20",
      "2026-11-21",
      "2026-11-22",
    ]);
  });

  it("builds a stable identifier for an activity", () => {
    expect(scheduleItemId("user-1", "2026-11-16", "WORKOUT")).toBe(
      "sch_user-1_2026-11-16_WORKOUT",
    );
  });
});

describe("the summary of a week of the schedule", () => {
  /** One activity of a day, with the fields the summary reads. */
  function item(
    overrides: Partial<SchedulePlanItem> & Pick<SchedulePlanItem, "id" | "type">,
  ): SchedulePlanItem {
    return {
      date: "2026-11-16",
      titleKey: "schedule.item.other",
      title: null,
      description: null,
      startTime: "08:00",
      endTime: "08:30",
      durationMinutes: 30,
      priority: "NORMAL",
      status: "PLANNED",
      source: "SYSTEM",
      relatedEntityId: null,
      isLocked: false,
      reason: null,
      metadata: null,
      ...overrides,
    } as SchedulePlanItem;
  }

  it("counts the workouts, the recovery, the activities and what is done", () => {
    const summary = summarizeScheduleWeek([
      [
        item({ id: "a", type: "WORKOUT", durationMinutes: 45, status: "COMPLETED" }),
        item({ id: "b", type: "MEAL" }),
      ],
      [item({ id: "c", type: "RECOVERY", status: "MISSED" })],
      [],
      [item({ id: "d", type: "WORKOUT", durationMinutes: 30 })],
    ]);

    expect(summary).toEqual({
      workoutItems: 2,
      recoveryItems: 1,
      totalItems: 4,
      completedItems: 1,
      missedItems: 1,
      remainingItems: 2,
      workoutMinutes: 75,
      caloriesBurned: null,
    });
  });

  it("reports an empty week as zeros, not as missing", () => {
    expect(summarizeScheduleWeek([[], [], []])).toEqual({
      workoutItems: 0,
      recoveryItems: 0,
      totalItems: 0,
      completedItems: 0,
      missedItems: 0,
      remainingItems: 0,
      workoutMinutes: 0,
      caloriesBurned: null,
    });
  });
});

describe("the activities left of a day", () => {
  it("counts only what is still to do", () => {
    const [first, second, third, fourth, fifth, ...rest] = buildDayPlan(dayInput());

    // A skipped, a missed or a cancelled activity is not left to do.
    const items = [
      { ...first!, status: "COMPLETED" as const },
      { ...second!, status: "SKIPPED" as const },
      { ...third!, status: "MISSED" as const },
      { ...fourth!, status: "CANCELLED" as const },
      { ...fifth!, status: "IN_PROGRESS" as const },
      ...rest.map((item) => ({ ...item, status: "PLANNED" as const })),
    ];

    expect(summarizeScheduleDay(items).remainingItems).toBe(1 + rest.length);
  });
});
describe("the resolution of the conflicts of a day", () => {
  function planItem(
    overrides: Partial<SchedulePlanItem> & Pick<SchedulePlanItem, "id" | "type">,
  ): SchedulePlanItem {
    return {
      date: "2026-11-16",
      titleKey: "schedule.item.other",
      title: "Activity",
      description: null,
      startTime: "08:00",
      endTime: "08:30",
      durationMinutes: 30,
      priority: "NORMAL",
      status: "PLANNED",
      source: "SYSTEM",
      relatedEntityId: null,
      isLocked: false,
      reason: null,
      metadata: null,
      ...overrides,
    } as SchedulePlanItem;
  }

  const windows = [{ start: "06:00", end: "22:00" }];

  it("moves the most flexible activity of the pair", () => {
    const result = resolveConflicts({
      windows,
      items: [
        planItem({
          id: "workout",
          type: "WORKOUT",
          startTime: "18:00",
          endTime: "18:45",
          durationMinutes: 45,
        }),
        planItem({
          id: "hydration",
          type: "HYDRATION",
          startTime: "18:00",
          endTime: "18:05",
          durationMinutes: 5,
        }),
      ],
    });

    // The hydration moves, the workout stays where the user planned it.
    expect(result.moves.map((move) => move.itemId)).toEqual(["hydration"]);
    expect(result.remainingConflicts).toEqual([]);
  });

  it("never moves a locked activity", () => {
    const result = resolveConflicts({
      windows,
      items: [
        planItem({
          id: "locked",
          type: "WORKOUT",
          isLocked: true,
          startTime: "18:00",
          endTime: "18:45",
          durationMinutes: 45,
        }),
        planItem({
          id: "hydration",
          type: "HYDRATION",
          startTime: "18:00",
          endTime: "18:05",
          durationMinutes: 5,
        }),
      ],
    });

    // The locked activity cannot move, so the other one gives way.
    expect(result.moves.map((move) => move.itemId)).toEqual(["hydration"]);
    expect(result.remainingConflicts).toEqual([]);
  });

  it("never moves an activity that is over", () => {
    const result = resolveConflicts({
      windows,
      items: [
        planItem({
          id: "done",
          type: "WORKOUT",
          status: "COMPLETED",
          startTime: "18:00",
          endTime: "18:45",
          durationMinutes: 45,
        }),
        planItem({
          id: "hydration",
          type: "HYDRATION",
          status: "COMPLETED",
          startTime: "18:00",
          endTime: "18:05",
          durationMinutes: 5,
        }),
      ],
    });

    expect(result.moves).toEqual([]);
    expect(result.remainingConflicts.length).toBe(1);
  });

  it("keeps the length of the activity it moves", () => {
    const result = resolveConflicts({
      windows,
      items: [
        planItem({
          id: "workout",
          type: "WORKOUT",
          startTime: "18:00",
          endTime: "18:45",
          durationMinutes: 45,
        }),
        planItem({
          id: "meal",
          type: "MEAL",
          startTime: "18:10",
          endTime: "18:40",
          durationMinutes: 30,
        }),
      ],
    });

    const move = result.moves[0]!;
    const start = parseScheduleTime(move.startTime)!;
    const end = parseScheduleTime(move.endTime)!;

    expect(end - start).toBe(30);
  });

  it("reports the conflicts it could not clear", () => {
    const result = resolveConflicts({
      // A window that is too short for the workout that has to move.
      windows: [{ start: "18:00", end: "18:10" }],
      items: [
        planItem({
          id: "workout",
          type: "WORKOUT",
          startTime: "18:00",
          endTime: "18:45",
          durationMinutes: 45,
        }),
        planItem({
          id: "hydration",
          type: "HYDRATION",
          startTime: "18:00",
          endTime: "18:05",
          durationMinutes: 5,
        }),
      ],
    });

    expect(result.remainingConflicts.length).toBe(1);
  });

  it("leaves a day without conflict alone", () => {
    const result = resolveConflicts({
      windows,
      items: [
        planItem({ id: "a", type: "MEAL", startTime: "07:30", endTime: "08:00" }),
        planItem({ id: "b", type: "MEAL", startTime: "12:30", endTime: "13:00" }),
      ],
    });

    expect(result.moves).toEqual([]);
    expect(result.remainingConflicts).toEqual([]);
  });
});
