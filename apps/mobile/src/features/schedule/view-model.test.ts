import { describe, expect, it } from "vitest";

import type { ScheduleItem } from "@aivo/types";

import {
  itemActions,
  itemExplanation,
  itemReasonKey,
  itemState,
  itemStatusKey,
  itemTitleKey,
  itemTypeKey,
} from "./view-model";

const item = {
  id: "item-1",
  userId: "user-1",
  date: "2026-11-16",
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
  createdAt: "2026-11-16T00:00:00.000Z",
  updatedAt: "2026-11-16T00:00:00.000Z",
} as ScheduleItem;

describe("the view model of the schedule", () => {
  it("keeps the key of a generated activity", () => {
    expect(itemTitleKey(item)).toBe("schedule.item.workout");
  });

  it("keeps no key for an activity the user typed", () => {
    expect(itemTitleKey({ ...item, titleKey: null })).toBeNull();
  });

  it("builds the key of the kind of an activity", () => {
    expect(itemTypeKey("MEAL")).toBe("schedule.item.type.MEAL");
  });

  it("builds the key of the status of an activity", () => {
    expect(itemStatusKey("COMPLETED")).toBe("schedule.status.COMPLETED");
  });

  it("builds the key of the reason of an activity", () => {
    expect(itemReasonKey(item)).toBe("schedule.reason.PREFERRED_WINDOW");
    expect(itemReasonKey({ ...item, reason: null })).toBeNull();
  });

  it("prefers the wording of the model over the reason of the engine", () => {
    expect(
      itemExplanation({
        ...item,
        explanation: "Buổi tối là khung giờ bạn thường tập.",
      }),
    ).toEqual({
      kind: "wording",
      text: "Buổi tối là khung giờ bạn thường tập.",
    });
  });

  it("falls back to the reason of the engine without a model", () => {
    expect(itemExplanation(item)).toEqual({
      kind: "reason",
      key: "schedule.reason.PREFERRED_WINDOW",
    });
  });

  it("has no explanation without a reason and without a model", () => {
    expect(itemExplanation({ ...item, reason: null })).toBeNull();
  });

  it("treats a completed activity as done", () => {
    expect(itemState({ ...item, status: "COMPLETED" })).toBe("done");
  });

  it("treats a missed activity as missed", () => {
    expect(itemState({ ...item, status: "MISSED" })).toBe("missed");
    expect(itemState({ ...item, status: "SKIPPED" })).toBe("missed");
  });

  it("treats a rescheduled activity as active", () => {
    expect(itemState({ ...item, status: "RESCHEDULED" })).toBe("active");
  });

  it("never offers to move a locked activity", () => {
    expect(itemActions({ ...item, isLocked: true }).canMove).toBe(false);
    expect(itemActions(item).canMove).toBe(true);
  });

  it("never offers to skip a completed activity", () => {
    const completed = { ...item, status: "COMPLETED" as const };

    expect(itemActions(completed).canSkip).toBe(false);
    expect(itemActions(completed).canComplete).toBe(false);
  });
});
