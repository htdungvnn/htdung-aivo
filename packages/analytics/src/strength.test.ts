import { describe, expect, it } from "vitest";

import type { ProgramSlot } from "@aivo/types";

import {
  DELOAD_VOLUME_SHARE,
  estimatedOneRepMax,
  estimatedOneRepMaxBrzycki,
  effectiveReps,
  isDeloadWeek,
  nextReps,
  nextWeekPrescription,
  rateOfPerceivedExertion,
  repsInReserve,
  setDifficulty,
  tempoFactor,
  trainingMax,
  workingWeight,
  type SlotOutcome,
} from "./strength";

/**
 * A slot of a program.
 */
function slot(overrides: Partial<ProgramSlot> = {}): ProgramSlot {
  return {
    pattern: "SQUAT",
    exerciseId: "SQUAT",
    sets: 3,
    reps: 12,
    holdSeconds: null,
    targetDifficulty: 9,
    ...overrides,
  };
}

/**
 * An outcome of a slot.
 */
function outcome(overrides: Partial<SlotOutcome> = {}): SlotOutcome {
  return {
    exerciseId: "SQUAT",
    sets: 3,
    validReps: 3,
    ...overrides,
  };
}

describe("the difficulty of a set", () => {
  it("counts the valid repetitions", () => {
    expect(effectiveReps({ validReps: 10, sets: 3 })).toBe(10);
  });

  it("counts nothing when there is no repetition", () => {
    expect(effectiveReps({ validReps: 0, sets: 3 })).toBe(0);
  });

  it("weighs a slow repetition three times", () => {
    expect(tempoFactor(3_000)).toBe(3);
    expect(tempoFactor(1_500)).toBe(1);
  });

  it("keeps the normal tempo when the tempo was not measured", () => {
    expect(tempoFactor(null)).toBe(1);
    expect(tempoFactor(undefined)).toBe(1);
  });

  it("weighs a full range one and a half times", () => {
    expect(effectiveReps({ validReps: 10, sets: 3, rangeProgress: 1 })).toBe(15);
    expect(effectiveReps({ validReps: 10, sets: 3, rangeProgress: 0.5 })).toBe(10);
  });

  it("multiplies the tempo and the range", () => {
    expect(
      effectiveReps({
        validReps: 10,
        sets: 3,
        eccentricMs: 3_000,
        rangeProgress: 1,
      }),
    ).toBe(45);
  });

  it("multiplies the difficulty by the number of sets", () => {
    expect(setDifficulty({ validReps: 10, sets: 3 })).toBe(30);
  });

  it("has no difficulty without sets", () => {
    expect(setDifficulty({ validReps: 10, sets: 0 })).toBe(0);
  });
});

describe("the maximum of one repetition", () => {
  it("estimates it with the Epley formula", () => {
    expect(estimatedOneRepMax(100, 10)).toBeCloseTo(133.33, 1);
  });

  it("estimates it with the Brzycki formula", () => {
    expect(estimatedOneRepMaxBrzycki(100, 10)).toBeCloseTo(133.33, 1);
  });

  it("refuses a repetition count the formula cannot carry", () => {
    expect(estimatedOneRepMax(100, 20)).toBeNull();
    expect(estimatedOneRepMaxBrzycki(100, 37)).toBeNull();
  });

  it("has no maximum without a load", () => {
    expect(estimatedOneRepMax(0, 10)).toBeNull();
  });

  it("takes ninety percent of the maximum as the training max", () => {
    expect(trainingMax(100)).toBe(90);
  });

  it("removes about three percent per repetition in reserve", () => {
    expect(workingWeight(100, 0)).toBe(100);
    expect(workingWeight(100, 3)).toBeCloseTo(90.01, 1);
  });

  it("reads the exertion from the repetitions in reserve", () => {
    expect(rateOfPerceivedExertion(2)).toBe(8);
    expect(repsInReserve(8)).toBe(2);
  });
});

describe("the progression of a week", () => {
  it("adds a repetition when every set reached the target", () => {
    const next = nextReps(slot(), [
      outcome({ validReps: 3 }),
      outcome({ validReps: 3 }),
      outcome({ validReps: 3 }),
    ]);

    expect(next.reps).toBe(13);
    expect(next.decision).toBe("PROGRESSED");
  });

  it("keeps the repetitions when most sets reached the target", () => {
    const next = nextReps(slot(), [
      outcome({ validReps: 3 }),
      outcome({ validReps: 3 }),
      outcome({ validReps: 0 }),
    ]);

    expect(next.reps).toBe(12);
    expect(next.decision).toBe("HELD");
  });

  it("removes ten percent when most sets missed the target", () => {
    const next = nextReps(slot(), [
      outcome({ validReps: 3 }),
      outcome({ validReps: 0 }),
      outcome({ validReps: 0 }),
    ]);

    expect(next.reps).toBe(11);
    expect(next.decision).toBe("REDUCED");
  });

  it("never removes every repetition", () => {
    const next = nextReps(slot({ reps: 2 }), [outcome({ validReps: 0 })]);

    expect(next.reps).toBe(2);
  });

  it("keeps the slot when there is no outcome", () => {
    const next = nextReps(slot(), []);

    expect(next.reps).toBe(12);
    expect(next.decision).toBe("HELD");
  });

  it("keeps a hold as a hold", () => {
    const next = nextReps(slot({ reps: null, holdSeconds: 40 }), []);

    expect(next.reps).toBeNull();
  });
});

describe("the deload week", () => {
  it("comes every fourth week", () => {
    expect(isDeloadWeek(3)).toBe(true);
    expect(isDeloadWeek(7)).toBe(true);
    expect(isDeloadWeek(0)).toBe(false);
    expect(isDeloadWeek(2)).toBe(false);
  });

  it("never comes before the first week", () => {
    expect(isDeloadWeek(-1)).toBe(false);
  });

  it("lowers the volume of the week", () => {
    const prescription = nextWeekPrescription({
      slots: [slot()],
      lastWeek: [outcome({ validReps: 3 })],
      weekIndex: 3,
    });

    expect(prescription[0]!.decision).toBe("DELOADED");
    expect(prescription[0]!.sets).toBe(
      Math.round(3 * DELOAD_VOLUME_SHARE),
    );
  });

  it("does not progress during a deload week", () => {
    const prescription = nextWeekPrescription({
      slots: [slot()],
      lastWeek: [outcome({ validReps: 3 })],
      weekIndex: 3,
    });

    expect(prescription[0]!.reps).toBe(12);
  });

  it("progresses during a normal week", () => {
    const prescription = nextWeekPrescription({
      slots: [slot()],
      lastWeek: [outcome({ validReps: 3 })],
      weekIndex: 0,
    });

    expect(prescription[0]!.decision).toBe("PROGRESSED");
    expect(prescription[0]!.reps).toBe(13);
  });

  it("keeps the achieved difficulty of the week", () => {
    const prescription = nextWeekPrescription({
      slots: [slot()],
      lastWeek: [outcome({ validReps: 3 })],
      weekIndex: 0,
    });

    expect(prescription[0]!.achievedDifficulty).toBe(9);
  });
});
