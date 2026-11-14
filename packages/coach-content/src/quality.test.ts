import { describe, expect, it } from "vitest";

import { calculateMovementQuality, measureConsistency } from "./quality";

describe("the movement quality score", () => {
  it("has no score when no repetition was performed", () => {
    const score = calculateMovementQuality({
      validRepRatio: 1,
      romConsistency: 1,
      tempoConsistency: 1,
      formIssueCount: 0,
      totalReps: 0,
    });

    expect(score).toBeNull();
  });

  it("gives a perfect session a high score", () => {
    const score = calculateMovementQuality({
      validRepRatio: 1,
      romConsistency: 1,
      tempoConsistency: 1,
      formIssueCount: 0,
      totalReps: 10,
    });

    expect(score).toBe(100);
  });

  it("lowers the score when the repetitions were not valid", () => {
    const perfect = calculateMovementQuality({
      validRepRatio: 1,
      romConsistency: 1,
      tempoConsistency: 1,
      formIssueCount: 0,
      totalReps: 10,
    });

    const sloppy = calculateMovementQuality({
      validRepRatio: 0.5,
      romConsistency: 1,
      tempoConsistency: 1,
      formIssueCount: 0,
      totalReps: 10,
    });

    expect(sloppy).toBeLessThan(perfect!);
  });

  it("lowers the score when form issues were detected", () => {
    const clean = calculateMovementQuality({
      validRepRatio: 1,
      romConsistency: 1,
      tempoConsistency: 1,
      formIssueCount: 0,
      totalReps: 10,
    });

    const withIssues = calculateMovementQuality({
      validRepRatio: 1,
      romConsistency: 1,
      tempoConsistency: 1,
      formIssueCount: 5,
      totalReps: 10,
    });

    expect(withIssues).toBeLessThan(clean!);
  });

  it("never returns a score outside of the range", () => {
    const score = calculateMovementQuality({
      validRepRatio: -5,
      romConsistency: -5,
      tempoConsistency: -5,
      formIssueCount: 500,
      totalReps: 10,
    });

    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe("the consistency of a series", () => {
  it("is perfect for a single measurement", () => {
    expect(measureConsistency([100])).toBe(1);
  });

  it("is perfect for identical measurements", () => {
    expect(measureConsistency([100, 100, 100])).toBe(1);
  });

  it("drops for scattered measurements", () => {
    const consistent = measureConsistency([100, 100, 100]);
    const scattered = measureConsistency([100, 50, 150]);

    expect(scattered).toBeLessThan(consistent);
  });

  it("never returns a value outside of the range", () => {
    expect(measureConsistency([1, 100, 2])).toBeGreaterThanOrEqual(0);
    expect(measureConsistency([1, 100, 2])).toBeLessThanOrEqual(1);
  });
});
