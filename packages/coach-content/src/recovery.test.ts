import { describe, expect, it } from "vitest";

import { estimateRecovery, readinessCategory } from "./recovery";
import type { RecoveryInputs } from "./recovery";

/**
 * The inputs of a rested user.
 */
const RESTED: RecoveryInputs = {
  sessionLoad: 0,
  hoursSinceLastSession: 96,
  soreness: 1,
  energy: 9,
  sleepHours: 8,
  proteinRemainingGrams: 0,
  caloriesRemaining: 400,
  nutritionOnTrack: true,
};

describe("the readiness category", () => {
  it("maps a high score to the ready category", () => {
    expect(readinessCategory(90)).toBe("READY");
  });

  it("maps a low score to the recovery category", () => {
    expect(readinessCategory(20)).toBe("RECOVERY_RECOMMENDED");
  });

  it("maps a middle score to the moderate category", () => {
    expect(readinessCategory(55)).toBe("MODERATE_RECOVERY_NEEDED");
  });
});

describe("the recovery estimate", () => {
  it("gives a rested user a high score", () => {
    const estimate = estimateRecovery(RESTED);

    expect(estimate.score).toBeGreaterThanOrEqual(80);
    expect(estimate.category).toBe("READY");
  });

  it("lowers the score after a heavy session", () => {
    const rested = estimateRecovery(RESTED);
    const tired = estimateRecovery({ ...RESTED, sessionLoad: 500 });

    expect(tired.score).toBeLessThan(rested.score);
    expect(tired.factors).toContain("recent_session_load");
  });

  it("lowers the score after a short night", () => {
    const rested = estimateRecovery(RESTED);
    const sleepDeprived = estimateRecovery({ ...RESTED, sleepHours: 4 });

    expect(sleepDeprived.score).toBeLessThan(rested.score);
    expect(sleepDeprived.factors).toContain("short_sleep");
  });

  it("lowers the score when the user is sore", () => {
    const rested = estimateRecovery(RESTED);
    const sore = estimateRecovery({ ...RESTED, soreness: 9 });

    expect(sore.score).toBeLessThan(rested.score);
    expect(sore.factors).toContain("reported_soreness");
  });

  it("lowers the score when the protein target was missed", () => {
    const rested = estimateRecovery(RESTED);
    const missingProtein = estimateRecovery({
      ...RESTED,
      proteinRemainingGrams: 60,
    });

    expect(missingProtein.score).toBeLessThan(rested.score);
    expect(missingProtein.factors).toContain("protein_target_missed");
  });

  it("never returns a score outside of the range", () => {
    const estimate = estimateRecovery({
      ...RESTED,
      sessionLoad: 100_000,
      soreness: 10,
      sleepHours: 0,
      proteinRemainingGrams: 200,
    });

    expect(estimate.score).toBeGreaterThanOrEqual(0);
    expect(estimate.score).toBeLessThanOrEqual(100);
  });

  it("lists the inputs it could not use", () => {
    const estimate = estimateRecovery({
      ...RESTED,
      soreness: null,
      sleepHours: null,
      energy: null,
    });

    expect(estimate.missingInputs).toContain("soreness");
    expect(estimate.missingInputs).toContain("sleepHours");
    expect(estimate.missingInputs).toContain("energy");
  });

  it("is more confident when it has more inputs", () => {
    const complete = estimateRecovery(RESTED);
    const partial = estimateRecovery({
      ...RESTED,
      soreness: null,
      sleepHours: null,
      energy: null,
      nutritionOnTrack: null,
      proteinRemainingGrams: null,
      caloriesRemaining: null,
    });

    expect(complete.confidence).toBeGreaterThan(partial.confidence);
  });

  it("never returns a confidence outside of the range", () => {
    const estimate = estimateRecovery({
      ...RESTED,
      soreness: null,
      sleepHours: null,
      energy: null,
      nutritionOnTrack: null,
      proteinRemainingGrams: null,
      caloriesRemaining: null,
      hoursSinceLastSession: null,
    });

    expect(estimate.confidence).toBeGreaterThanOrEqual(0);
    expect(estimate.confidence).toBeLessThanOrEqual(1);
  });
});
