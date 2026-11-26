import { describe, expect, it } from "vitest";

import type { ScheduleDaySummary } from "@aivo/types";

import { scheduleDayProgress } from "./schedule-summary";

function summary(
  overrides: Partial<ScheduleDaySummary> = {},
): ScheduleDaySummary {
  return {
    totalItems: 0,
    completedItems: 0,
    missedItems: 0,
    remainingItems: 0,
    workoutMinutes: 0,
    caloriesBurned: null,
    ...overrides,
  };
}

describe("scheduleDayProgress", () => {
  it("reports nothing done on an empty day", () => {
    expect(scheduleDayProgress(summary())).toEqual({
      completed: 0,
      total: 0,
      percent: 0,
    });
  });

  it("rounds the share of the activities that are done", () => {
    expect(
      scheduleDayProgress(summary({ totalItems: 10, completedItems: 3 })),
    ).toEqual({ completed: 3, total: 10, percent: 30 });
  });

  it("rounds a third of the day up", () => {
    expect(
      scheduleDayProgress(summary({ totalItems: 3, completedItems: 1 })),
    ).toEqual({ completed: 1, total: 3, percent: 33 });
  });

  it("reports a finished day at a hundred", () => {
    expect(
      scheduleDayProgress(summary({ totalItems: 4, completedItems: 4 })),
    ).toEqual({ completed: 4, total: 4, percent: 100 });
  });

  it("never goes below zero", () => {
    expect(
      scheduleDayProgress(summary({ totalItems: 5, completedItems: 0 })),
    ).toEqual({ completed: 0, total: 5, percent: 0 });
  });

  it("keeps the count and the total of the summary", () => {
    const progress = scheduleDayProgress(
      summary({ totalItems: 7, completedItems: 2, missedItems: 1 }),
    );

    expect(progress.completed).toBe(2);
    expect(progress.total).toBe(7);
  });
});
