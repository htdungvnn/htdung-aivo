import { describe, expect, it } from "vitest";

import type { DailyMission } from "@aivo/types";

import { missionAction } from "./mission-action";

const base = {
  id: "m",
  date: "2026-11-14",
  kind: "LOG_ALL_MEALS",
  type: "NUTRITION",
  target: 3,
  currentValue: 1,
  unit: "COUNT",
  difficulty: "MEDIUM",
  xpReward: 20,
  status: "PENDING",
  source: "PLAN",
  manual: false,
  completedAt: null,
} as DailyMission;

describe("the action of a mission", () => {
  it("leads a meal mission to the meal log", () => {
    expect(missionAction(base)?.href).toBe("/plan/nutrition/log");
  });

  it("leads a workout mission to the workout", () => {
    expect(missionAction({ ...base, kind: "WORKOUT_COMPLETE" })?.href).toBe(
      "/plan/workout",
    );
  });

  it("leads the weight mission to the weight entry", () => {
    const action = missionAction({ ...base, kind: "RECORD_WEIGHT" });

    expect(action?.href).toBe("/profile/personal");
    expect(action?.labelAction).toBe("log_weight");
  });

  it("offers nothing for a manual, finished or unmapped mission", () => {
    expect(missionAction({ ...base, manual: true })).toBeNull();
    expect(missionAction({ ...base, status: "COMPLETED" })).toBeNull();
    expect(missionAction({ ...base, kind: "STEPS" })).toBeNull();
  });
});
