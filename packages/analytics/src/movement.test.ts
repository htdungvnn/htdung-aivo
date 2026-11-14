import { describe, expect, it } from "vitest";

import {
  aggregateFormIssues,
  calculateMovementAnalytics,
  calculateSessionQuality,
  calculateValidRepRate,
  compareFormIssues,
  confidenceForMovement,
} from "./movement";

/**
 * One exercise of a session.
 */
function exercise(
  detectedReps = 40,
  validReps = 36,
  formIssues: { ruleId: string; count: number }[] = [],
) {
  return {
    exerciseId: "SQUAT",
    detectedReps,
    validReps,
    averageRepDurationMs: 2600,
    minimumAngle: 94,
    maximumAngle: 168,
    formIssues,
  };
}

/**
 * One session of the coach domain.
 */
function session(
  id: string,
  date: string,
  exercises = [exercise()],
) {
  return { id, date, exercises };
}

describe("the share of the valid repetitions", () => {
  it("computes the rate", () => {
    expect(calculateValidRepRate(40, 36)).toBeCloseTo(0.9);
  });

  it("returns null without a detected repetition", () => {
    expect(calculateValidRepRate(0, 0)).toBeNull();
  });

  it("never exceeds one", () => {
    expect(calculateValidRepRate(10, 12)).toBe(1);
  });
});

describe("the quality of a session", () => {
  it("scores a session", () => {
    const quality = calculateSessionQuality([exercise()]);

    expect(quality).not.toBeNull();
    expect(quality!).toBeGreaterThan(0);
    expect(quality!).toBeLessThanOrEqual(100);
  });

  it("returns null without a repetition", () => {
    expect(calculateSessionQuality([exercise(0, 0)])).toBeNull();
  });

  it("drops with the form issues", () => {
    const clean = calculateSessionQuality([exercise()]);
    const faulty = calculateSessionQuality([
      exercise(40, 36, [{ ruleId: "squat_insufficient_depth", count: 12 }]),
    ]);

    expect(faulty!).toBeLessThan(clean!);
  });
});

describe("the aggregation of the form issues", () => {
  it("adds the occurrences of every rule", () => {
    const issues = aggregateFormIssues([
      session("a", "2026-11-01", [
        exercise(40, 36, [{ ruleId: "squat_insufficient_depth", count: 12 }]),
      ]),
      session("b", "2026-11-02", [
        exercise(40, 36, [
          { ruleId: "squat_insufficient_depth", count: 3 },
          { ruleId: "squat_knee_alignment", count: 7 },
        ]),
      ]),
    ]);

    expect(issues).toEqual([
      { ruleId: "squat_insufficient_depth", count: 15 },
      { ruleId: "squat_knee_alignment", count: 7 },
    ]);
  });
});

describe("the trend of a form issue", () => {
  it("reports an improving issue when the occurrences drop", () => {
    const trends = compareFormIssues(
      [session("a", "2026-11-01", [exercise(40, 36, [{ ruleId: "depth", count: 7 }])])],
      [session("b", "2026-10-01", [exercise(40, 36, [{ ruleId: "depth", count: 18 }])])],
    );

    expect(trends[0]!.direction).toBe("down");
  });

  it("reports a stable issue when the occurrences stay the same", () => {
    const trends = compareFormIssues(
      [session("a", "2026-11-01", [exercise(40, 36, [{ ruleId: "depth", count: 7 }])])],
      [session("b", "2026-10-01", [exercise(40, 36, [{ ruleId: "depth", count: 7 }])])],
    );

    expect(trends[0]!.direction).toBe("stable");
  });
});

describe("the movement analytics", () => {
  it("adds the repetitions of the sessions", () => {
    const movement = calculateMovementAnalytics({
      sessions: [session("a", "2026-11-01"), session("b", "2026-11-02")],
      previousSessions: [],
    });

    expect(movement.detectedReps).toBe(80);
    expect(movement.validReps).toBe(72);
    expect(movement.validRepRate).toBeCloseTo(0.9);
  });

  it("keeps the rate missing without a repetition", () => {
    const movement = calculateMovementAnalytics({
      sessions: [session("a", "2026-11-01", [exercise(0, 0)])],
      previousSessions: [],
    });

    expect(movement.validRepRate).toBeNull();
    expect(movement.quality).toBeNull();
  });

  it("builds the series of the quality", () => {
    const movement = calculateMovementAnalytics({
      sessions: [session("a", "2026-11-01"), session("b", "2026-11-02")],
      previousSessions: [],
    });

    expect(movement.qualitySeries.points).toHaveLength(2);
    expect(movement.qualitySeries.points[0]!.value).not.toBeNull();
  });

  it("compares the quality with the previous period", () => {
    const movement = calculateMovementAnalytics({
      sessions: [session("a", "2026-11-01"), session("b", "2026-11-02")],
      previousSessions: [
        session("c", "2026-10-01", [exercise(40, 20)]),
        session("d", "2026-10-02", [exercise(40, 20)]),
      ],
    });

    expect(movement.qualityTrend.direction).toBe("up");
  });
});

describe("the confidence of a movement analysis", () => {
  it("is high with many sessions", () => {
    expect(confidenceForMovement(4)).toBe("high");
  });

  it("is low without a session", () => {
    expect(confidenceForMovement(0)).toBe("low");
  });
});
