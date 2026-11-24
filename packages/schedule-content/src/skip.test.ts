import { describe, expect, it } from "vitest";

import type { ScheduleItem } from "@aivo/types";

import {
  previewSkip,
  SCHEDULE_RECOVERY_REASONS,
  SCHEDULE_SKIP_REASONS,
  skipReasonKey,
  skipReplacesWorkout,
  snapshotOf,
} from "./skip";

function item(overrides: Partial<ScheduleItem> = {}): ScheduleItem {
  return {
    id: "item-1",
    userId: "user-1",
    date: "2026-11-24",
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
    createdAt: "2026-11-24T00:00:00.000Z",
    updatedAt: "2026-11-24T00:00:00.000Z",
    ...overrides,
  };
}

describe("the reasons of a skip", () => {
  it("offers the five reasons the user can give", () => {
    expect(SCHEDULE_SKIP_REASONS).toEqual([
      "BUSY",
      "TIRED",
      "SORE",
      "UNMOTIVATED",
      "OTHER",
    ]);
  });

  it("names every reason with a key of the dictionary", () => {
    for (const reason of SCHEDULE_SKIP_REASONS) {
      expect(skipReasonKey(reason)).toBe(`schedule.skip.${reason}`);
    }
  });
});

describe("the preview of a skip", () => {
  it("warns the user when the workout is replaced by a recovery session", () => {
    const preview = previewSkip(item(), "TIRED");

    expect(preview.replacesWorkout).toBe(true);
    expect(preview.reason).toBe("TIRED");
  });

  it("does not warn the user when the day does not change", () => {
    expect(previewSkip(item(), "BUSY").replacesWorkout).toBe(false);
    expect(previewSkip(item(), "UNMOTIVATED").replacesWorkout).toBe(false);
  });

  it("does not warn the user for an activity that is not a workout", () => {
    const meal = item({ type: "MEAL" });

    expect(previewSkip(meal, "TIRED").replacesWorkout).toBe(false);
  });

  it("always offers the undo", () => {
    expect(previewSkip(item(), "OTHER").canUndo).toBe(true);
  });
});

describe("the replacement of a workout", () => {
  it("replaces the workout when the user is tired or sore", () => {
    expect(SCHEDULE_RECOVERY_REASONS).toEqual(["TIRED", "SORE"]);

    for (const reason of SCHEDULE_RECOVERY_REASONS) {
      expect(skipReplacesWorkout(item(), reason)).toBe(true);
    }
  });

  it("keeps the plan as it is for the other reasons", () => {
    for (const reason of ["BUSY", "UNMOTIVATED", "OTHER"] as const) {
      expect(skipReplacesWorkout(item(), reason)).toBe(false);
    }
  });

  it("never replaces an activity that is not a workout", () => {
    for (const reason of SCHEDULE_RECOVERY_REASONS) {
      expect(skipReplacesWorkout(item({ type: "RECOVERY" }), reason)).toBe(
        false,
      );
    }
  });

  it("never replaces a workout without a reason", () => {
    expect(skipReplacesWorkout(item(), undefined)).toBe(false);
  });
});

describe("the snapshot of an activity", () => {
  it("keeps the status and the metadata the activity had", () => {
    const before = item({
      status: "PLANNED",
      metadata: { caloriesBurned: 180 },
    });

    const snapshot = snapshotOf(before);

    expect(snapshot.id).toBe("item-1");
    expect(snapshot.status).toBe("PLANNED");
    expect(snapshot.metadata).toEqual({ caloriesBurned: 180 });
  });

  it("keeps a null metadata as it is", () => {
    expect(snapshotOf(item()).metadata).toBeNull();
  });
});