import { describe, expect, it } from "vitest";

import {
  accumulateMuscleLoad,
  calculateSessionLoad,
  distributeMuscleLoad,
  estimateExerciseLoad,
} from "./load";

describe("the session load", () => {
  it("multiplies the duration in minutes by the perceived exertion", () => {
    expect(calculateSessionLoad(45, 7)).toBe(315);
  });

  it("is zero for a session without duration", () => {
    expect(calculateSessionLoad(0, 7)).toBe(0);
  });
});

describe("the exercise load", () => {
  it("is zero when no repetition was performed", () => {
    expect(estimateExerciseLoad(0, 2_500)).toBe(0);
  });

  it("grows with the number of repetitions", () => {
    const single = estimateExerciseLoad(1, 2_500);
    const double = estimateExerciseLoad(2, 2_500);

    expect(double).toBeGreaterThan(single);
  });

  it("grows with the duration of a repetition", () => {
    const fast = estimateExerciseLoad(10, 1_000);
    const slow = estimateExerciseLoad(10, 3_000);

    expect(slow).toBeGreaterThan(fast);
  });
});

describe("the muscle load", () => {
  it("distributes the load over the muscle groups of the exercise", () => {
    const distributed = distributeMuscleLoad("SQUAT", 100);

    expect(distributed["quadriceps"]).toBe(100);
    expect(distributed["glutes"]).toBe(90);
  });

  it("does not distribute the load over the groups the exercise does not train", () => {
    const distributed = distributeMuscleLoad("BICEP_CURL", 100);

    expect(distributed["chest"]).toBeUndefined();
    expect(distributed["biceps"]).toBe(100);
  });

  it("accumulates the load of several exercises", () => {
    const accumulated = accumulateMuscleLoad([
      { exerciseId: "SQUAT", load: 100 },
      { exerciseId: "LUNGE", load: 100 },
    ]);

    expect(accumulated["quadriceps"]).toBe(190);
    expect(accumulated["core"]).toBe(90);
  });
});
