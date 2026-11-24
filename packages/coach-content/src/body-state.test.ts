import { describe, expect, it } from "vitest";

import type { BodyState } from "@aivo/types";

import { bodyStateView } from "./body-state";

function bodyState(overrides: Partial<BodyState> = {}): BodyState {
  return {
    calculatedAt: "2026-11-13T03:00:00.000Z",
    readinessScore: 78,
    fatigueScore: 28,
    recoveryScore: 78,
    movementQualityScore: 82,
    readiness: "MOSTLY_READY",
    message: { key: "engineCopy.bodyState.mostlyReady" },
    factors: ["recent_session_load"],
    muscleGroups: [],
    nutrition: { remainingCalories: 300, remainingProteinGrams: 98 },
    confidence: 0.94,
    missingInputs: [],
    ...overrides,
  };
}

describe("the view model of the body state", () => {
  it("has no view without a state", () => {
    expect(bodyStateView(null)).toBeNull();
  });

  it("turns a score out of a hundred into a share", () => {
    const view = bodyStateView(bodyState());

    expect(view?.readinessProgress).toBe(0.78);
    expect(view?.readinessScore).toBe(78);
  });

  it("inverts the fatigue, because a high fatigue is a low readiness", () => {
    const view = bodyStateView(bodyState());
    const fatigue = view?.tiles.find((tile) => tile.id === "fatigue");

    expect(fatigue?.value).toBe(28);
    expect(fatigue?.progress).toBe(0.72);
  });

  it("keeps a missing score missing", () => {
    const view = bodyStateView(
      bodyState({ readinessScore: null, recoveryScore: null }),
    );

    expect(view?.readinessProgress).toBeNull();
    expect(
      view?.tiles.find((tile) => tile.id === "recovery")?.progress,
    ).toBeNull();
  });

  it("reads the confidence as a share", () => {
    const view = bodyStateView(bodyState({ confidence: 0.63 }));

    expect(view?.tiles.find((tile) => tile.id === "confidence")?.value).toBe(63);
    expect(
      view?.tiles.find((tile) => tile.id === "confidence")?.progress,
    ).toBe(0.63);
  });

  it("carries the factors of the state", () => {
    expect(bodyStateView(bodyState())?.factors).toEqual([
      "recent_session_load",
    ]);
  });
});
