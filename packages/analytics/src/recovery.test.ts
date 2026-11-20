import { describe, expect, it } from "vitest";

import {
  ACWR_PENALTY_MAX,
  acwrPenaltyOf,
  buildRecoveryTimeline,
  calculateMuscleRecovery,
  calculateRecoveryAnalytics,
  calculateRecoveryScore,
  confidenceForRecovery,
  recoveryStateForMuscle,
  recoveryStateForScore,
} from "./recovery";

/**
 * One session of the coach domain.
 */
function session(
  id: string,
  date: string,
  load: number,
  muscleLoad: { muscleGroup: string; load: number }[] = [],
) {
  return { id, date, load, muscleLoad };
}

/**
 * The inputs of a recovery estimate without the reported values.
 */
function inputs(
  overrides: Partial<Parameters<typeof calculateRecoveryScore>[0]> = {},
) {
  return {
    sessions: [] as ReturnType<typeof session>[],
    hoursSinceLastSession: 48,
    soreness: 3,
    energy: 8,
    sleepHours: 8,
    proteinRemainingGrams: 0,
    caloriesRemaining: 400,
    expectedDays: 30,
    ...overrides,
  };
}

describe("the recovery states", () => {
  it("maps a score onto a state", () => {
    expect(recoveryStateForScore(90)).toBe("ready");
    expect(recoveryStateForScore(70)).toBe("mostly_ready");
    expect(recoveryStateForScore(50)).toBe("moderate_recovery_needed");
    expect(recoveryStateForScore(10)).toBe("recovery_recommended");
  });
});

describe("the recovery score", () => {
  it("is full for a rested user", () => {
    const { score } = calculateRecoveryScore(
      inputs({ soreness: 1, energy: 10 }),
    );

    expect(score).toBe(100);
  });

  it("drops with the reported soreness", () => {
    const { score } = calculateRecoveryScore(
      inputs({ soreness: 8, energy: 10 }),
    );

    expect(score).toBeLessThan(100);
  });

  it("drops with a heavy session", () => {
    const { score } = calculateRecoveryScore(
      inputs({
        sessions: [session("a", "2026-11-14", 500)],
        hoursSinceLastSession: 2,
      }),
    );

    expect(score).toBeLessThan(100);
  });

  it("lists the inputs it could not use", () => {
    const { missingInputs } = calculateRecoveryScore(
      inputs({ soreness: null, energy: null, sleepHours: null }),
    );

    expect(missingInputs).toContain("soreness");
    expect(missingInputs).toContain("energy");
    expect(missingInputs).toContain("sleepHours");
  });

  it("never leaves the range", () => {
    const { score } = calculateRecoveryScore(
      inputs({
        sessions: [session("a", "2026-11-14", 5_000)],
        hoursSinceLastSession: 0,
        soreness: 10,
        energy: 1,
        sleepHours: 0,
        proteinRemainingGrams: 200,
        caloriesRemaining: -1_000,
      }),
    );

    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe("the recovery of a muscle group", () => {
  it("is ready when the group was trained long ago", () => {
    expect(recoveryStateForMuscle(400, 72)).toBe("ready");
  });

  it("needs a recovery when the group was trained hard and recently", () => {
    expect(recoveryStateForMuscle(400, 1)).toBe("recovery_recommended");
  });

  it("is ready without a load", () => {
    expect(recoveryStateForMuscle(0, 1)).toBe("ready");
  });
});

describe("the recovery of every muscle group", () => {
  it("accumulates the load of every session", () => {
    const muscles = calculateMuscleRecovery(
      [
        session("a", "2026-11-12", 100, [{ muscleGroup: "quadriceps", load: 100 }]),
        session("b", "2026-11-14", 200, [{ muscleGroup: "quadriceps", load: 200 }]),
      ],
      4,
    );

    expect(muscles).toHaveLength(1);
    expect(muscles[0]!.recentLoad).toBe(300);
    expect(muscles[0]!.hoursSinceLastLoad).toBe(4);
  });

  it("sorts the groups from the heaviest to the lightest", () => {
    const muscles = calculateMuscleRecovery(
      [
        session("a", "2026-11-14", 300, [
          { muscleGroup: "quadriceps", load: 300 },
          { muscleGroup: "chest", load: 50 },
        ]),
      ],
      4,
    );

    expect(muscles[0]!.muscleGroup).toBe("quadriceps");
  });
});

describe("the timeline of the recovery", () => {
  it("marks a day without a session as ready", () => {
    const timeline = buildRecoveryTimeline([], ["2026-11-13", "2026-11-14"]);

    expect(timeline).toEqual([
      { date: "2026-11-13", state: "ready" },
      { date: "2026-11-14", state: "ready" },
    ]);
  });

  it("marks a day with a heavy session", () => {
    const timeline = buildRecoveryTimeline(
      [session("a", "2026-11-14", 400)],
      ["2026-11-14"],
    );

    expect(timeline[0]!.state).not.toBe("ready");
  });
});

describe("the recovery analytics", () => {
  it("reports insufficient data when almost nothing is known", () => {
    const recovery = calculateRecoveryAnalytics(
      {
        sessions: [],
        hoursSinceLastSession: null,
        soreness: null,
        energy: null,
        sleepHours: null,
        proteinRemainingGrams: null,
        caloriesRemaining: null,
        expectedDays: 30,
      },
      ["2026-11-14"],
    );

    expect(recovery.state).toBe("insufficient_data");
    expect(recovery.missingInputs.length).toBeGreaterThan(3);
  });

  it("reports a ready user", () => {
    const recovery = calculateRecoveryAnalytics(inputs(), ["2026-11-14"]);

    expect(recovery.state).toBe("ready");
  });
});

describe("the penalty of the workload ratio", () => {
  it("is nothing below the caution threshold", () => {
    expect(acwrPenaltyOf(null)).toBe(0);
    expect(acwrPenaltyOf(1.0)).toBe(0);
    expect(acwrPenaltyOf(1.3)).toBe(0);
  });

  it("grows above the caution threshold", () => {
    expect(acwrPenaltyOf(1.5)).toBeGreaterThan(0);
    expect(acwrPenaltyOf(1.7)).toBeGreaterThan(acwrPenaltyOf(1.5));
  });

  it("never goes above its maximum", () => {
    expect(acwrPenaltyOf(5)).toBe(ACWR_PENALTY_MAX);
  });

  it("lowers the score of the recovery", () => {
    const rested = calculateRecoveryScore(inputs({ soreness: 1, energy: 10 }));
    const spiked = calculateRecoveryScore(
      inputs({ soreness: 1, energy: 10, acwr: 1.6 }),
    );

    expect(spiked.score).toBeLessThan(rested.score);
    expect(spiked.factors).toContain("workload_spike");
  });

  it("keeps the score of a normal workload", () => {
    const rested = calculateRecoveryScore(inputs({ soreness: 1, energy: 10 }));
    const normal = calculateRecoveryScore(
      inputs({ soreness: 1, energy: 10, acwr: 1.1 }),
    );

    expect(normal.score).toBe(rested.score);
    expect(normal.factors).not.toContain("workload_spike");
  });

  it("never leaves the range", () => {
    const { score } = calculateRecoveryScore(
      inputs({ soreness: 1, energy: 10, acwr: 9 }),
    );

    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe("the confidence of a recovery estimate", () => {
  it("is high with almost every input", () => {
    expect(confidenceForRecovery(1)).toBe("high");
  });

  it("is low with many missing inputs", () => {
    expect(confidenceForRecovery(5)).toBe("low");
  });
});
