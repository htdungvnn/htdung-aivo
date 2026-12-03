import { describe, expect, it } from "vitest";

import type { BodyState } from "@aivo/types";

import {
  MONOTONY_MAX,
  acwrState,
  calculateLoadAnalytics,
  calculateMonotony,
} from "./load-analytics";
import { buildHealthSnapshot, snapshotRecoveryOf } from "./snapshot";

/**
 * A body state with a readiness category.
 */
function bodyState(readiness: BodyState["readiness"]): BodyState {
  return {
    calculatedAt: "2026-11-20T00:00:00.000Z",
    readinessScore: 80,
    fatigueScore: 20,
    recoveryScore: 80,
    movementQualityScore: 90,
    readiness,
    message: null,
    factors: [],
    muscleGroups: [],
    nutrition: { remainingCalories: 500, remainingProteinGrams: 30 },
    confidence: 0.8,
    missingInputs: [],
  };
}

/**
 * The load of a day.
 */
function day(date: string, load: number) {
  return { date, load };
}

describe("the load analytics", () => {
  it("has no analytics when the user never trained", () => {
    expect(calculateLoadAnalytics([], "2026-11-20")).toBe(null);
  });

  it("needs the whole chronic window before it gives a ratio", () => {
    const days = Array.from({ length: 20 }, (_, index) =>
      day(`2026-11-${String(index + 1).padStart(2, "0")}`, 100),
    );

    const load = calculateLoadAnalytics(days, "2026-11-20");

    expect(load?.acwr).toBe(null);
    expect(load?.acuteLoad).toBeGreaterThan(0);
  });

  it("gives a ratio when the history is long enough", () => {
    const days = Array.from({ length: 28 }, (_, index) =>
      day(`2026-11-${String(index + 1).padStart(2, "0")}`, 100),
    );

    const load = calculateLoadAnalytics(days, "2026-11-28");

    expect(load?.acwr).not.toBe(null);
    expect(load?.chronicLoad).toBe(100);
  });

  it("reads a constant week as a monotonous one", () => {
    const days = [
      day("2026-11-14", 100),
      day("2026-11-15", 100),
      day("2026-11-16", 100),
    ];

    expect(calculateMonotony(days)).toBe(MONOTONY_MAX);
  });

  it("keeps a flat week serializable, not infinite", () => {
    const days = [
      day("2026-11-22", 100),
      day("2026-11-23", 100),
      day("2026-11-24", 100),
      day("2026-11-25", 100),
      day("2026-11-26", 100),
      day("2026-11-27", 100),
      day("2026-11-28", 100),
    ];

    const load = calculateLoadAnalytics(days, "2026-11-28");

    expect(load?.monotony).not.toBe(null);
    expect(Number.isFinite(load?.monotony)).toBe(true);
    expect(Number.isFinite(load?.strain)).toBe(true);
    expect(JSON.parse(JSON.stringify(load?.strain))).not.toBe(null);
  });

  it("has no monotony with a single day", () => {
    expect(calculateMonotony([day("2026-11-14", 100)])).toBe(null);
  });

  it("names the state of the ratio", () => {
    expect(acwrState(0.7)).toBe("DETRAINING");
    expect(acwrState(1)).toBe("SWEET_SPOT");
    expect(acwrState(1.4)).toBe("CAUTION");
    expect(acwrState(1.8)).toBe("HIGH_RISK");
  });
});

describe("the recovery of the snapshot", () => {
  it("has no recovery without a body state", () => {
    expect(snapshotRecoveryOf(null)).toBe(null);
  });

  it("reads a ready body as a good day", () => {
    expect(snapshotRecoveryOf(bodyState("READY"))).toBe("GOOD");
    expect(snapshotRecoveryOf(bodyState("MOSTLY_READY"))).toBe("GOOD");
  });

  it("reads a tired body as a low day", () => {
    expect(snapshotRecoveryOf(bodyState("RECOVERY_RECOMMENDED"))).toBe("LOW");
    expect(snapshotRecoveryOf(bodyState("MODERATE_RECOVERY_NEEDED"))).toBe(
      "MODERATE",
    );
  });

  it("never invents a recovery from an estimate without data", () => {
    expect(snapshotRecoveryOf(bodyState("INSUFFICIENT_DATA"))).toBe(null);
  });
});

describe("the health snapshot", () => {
  it("has no target and no state for a user with no data", () => {
    const snapshot = buildHealthSnapshot({
      computedAt: "2026-11-20T00:00:00.000Z",
      date: "2026-11-20",
      nutritionTarget: null,
      bodyState: null,
      loadDays: [],
      dailySteps: null,
      missingInputs: [],
    });

    expect(snapshot.nutritionTarget).toBe(null);
    expect(snapshot.bodyState).toBe(null);
    expect(snapshot.recovery).toBe(null);
    expect(snapshot.load).toBe(null);
  });

  it("keeps the target and the state that were in force", () => {
    const snapshot = buildHealthSnapshot({
      computedAt: "2026-11-20T00:00:00.000Z",
      date: "2026-11-20",
      nutritionTarget: {
        calories: 1850,
        proteinGrams: 140,
        fatGrams: 55,
        carbohydrateGrams: 200,
      },
      bodyState: bodyState("MOSTLY_READY"),
      loadDays: [],
      dailySteps: 8000,
      missingInputs: [],
    });

    expect(snapshot.nutritionTarget?.calories).toBe(1850);
    expect(snapshot.recovery).toBe("GOOD");
    expect(snapshot.dailySteps).toBe(8000);
  });

  it("never repeats a missing input", () => {
    const snapshot = buildHealthSnapshot({
      computedAt: "2026-11-20T00:00:00.000Z",
      date: "2026-11-20",
      nutritionTarget: null,
      bodyState: null,
      loadDays: [],
      dailySteps: null,
      missingInputs: ["sleep", "sleep", "soreness"],
    });

    expect(snapshot.missingInputs).toEqual(["sleep", "soreness"]);
  });

  it("carries the load of the training", () => {
    const snapshot = buildHealthSnapshot({
      computedAt: "2026-11-20T00:00:00.000Z",
      date: "2026-11-20",
      nutritionTarget: null,
      bodyState: null,
      loadDays: [day("2026-11-19", 120)],
      dailySteps: null,
      missingInputs: [],
    });

    expect(snapshot.load?.acuteLoad).toBe(120);
  });
});
