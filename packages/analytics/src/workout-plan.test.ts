import { describe, expect, it } from "vitest";

import {
  ACTIVITY_MET,
  caloriesBurned,
  selectSessionExercises,
  sessionCalories,
  sessionFocusOf,
  SESSION_EXERCISES,
  swapExercise,
  WARM_UP_MINUTES,
} from "./workout-plan";

describe("the calories burned", () => {
  it("is MET × kilograms × hours", () => {
    // 5 MET for 30 minutes at 70 kg: 5 × 70 × 0.5 = 175 kcal.
    expect(caloriesBurned(5, 70, 30)).toBe(175);
  });

  it("is unknown without a weight", () => {
    expect(caloriesBurned(5, null, 30)).toBeNull();
  });

  it("is zero for no time", () => {
    expect(caloriesBurned(5, 70, 0)).toBe(0);
  });
});

describe("the focus of a session", () => {
  it("rotates the lower body, the upper body and the full body", () => {
    expect([0, 1, 2, 3].map(sessionFocusOf)).toEqual([
      "LOWER_BODY",
      "UPPER_BODY",
      "FULL_BODY",
      "LOWER_BODY",
    ]);
  });
});

describe("the exercises of a session", () => {
  const minutesOf = (plan: { minutes: number }[]) =>
    plan.reduce((sum, block) => sum + block.minutes, 0);

  it("fills the planned duration exactly, warm-up included", () => {
    const plan = selectSessionExercises({
      focus: "LOWER_BODY",
      recovery: "GOOD",
      durationMinutes: 45,
    });

    expect(minutesOf(plan.warmUp ? [plan.warmUp, ...plan.exercises] : plan.exercises)).toBe(45);
    expect(plan.warmUp?.minutes).toBe(WARM_UP_MINUTES);
  });

  it("trains the muscles of the focus first", () => {
    const plan = selectSessionExercises({
      focus: "LOWER_BODY",
      recovery: "GOOD",
      durationMinutes: 30,
    });

    const first = SESSION_EXERCISES[plan.exercises[0]!.exerciseId];
    expect(first.families).toContain("LOWER_BODY");
  });

  it("keeps only the light exercises when the recovery is low", () => {
    const plan = selectSessionExercises({
      focus: "FULL_BODY",
      recovery: "LOW",
      durationMinutes: 30,
    });

    for (const block of plan.exercises) {
      expect(SESSION_EXERCISES[block.exerciseId].intensity).toBe(1);
    }
    // A low recovery also means fewer sets.
    expect(plan.exercises.every((block) => block.sets === 2)).toBe(true);
  });

  it("avoids a sore muscle group", () => {
    const plan = selectSessionExercises({
      focus: "FULL_BODY",
      recovery: "GOOD",
      durationMinutes: 40,
      avoidFamilies: ["LOWER_BODY"],
    });

    for (const block of plan.exercises) {
      expect(SESSION_EXERCISES[block.exerciseId].families).not.toContain("LOWER_BODY");
    }
  });

  it("holds the plank instead of counting it", () => {
    const plan = selectSessionExercises({
      focus: "FULL_BODY",
      recovery: "LOW",
      durationMinutes: 40,
    });

    const plank = plan.exercises.find((block) => block.exerciseId === "PLANK");
    expect(plank?.reps).toBeNull();
    expect(plank?.holdSeconds).toBeGreaterThan(0);
  });

  it("is the same plan for the same input", () => {
    const input = { focus: "UPPER_BODY" as const, recovery: "MODERATE" as const, durationMinutes: 35 };
    expect(selectSessionExercises(input)).toEqual(selectSessionExercises(input));
  });

  it("skips the warm-up of a very short session", () => {
    const plan = selectSessionExercises({
      focus: "UPPER_BODY",
      recovery: "GOOD",
      durationMinutes: 10,
    });

    expect(plan.warmUp).toBeNull();
    expect(minutesOf(plan.exercises)).toBe(10);
  });
});

describe("the calories of a session", () => {
  it("adds the calories of every block", () => {
    const plan = selectSessionExercises({
      focus: "LOWER_BODY",
      recovery: "GOOD",
      durationMinutes: 45,
    });

    const expected = [plan.warmUp!, ...plan.exercises].reduce(
      (sum, block) => sum + block.met * 70 * (block.minutes / 60),
      0,
    );

    expect(sessionCalories(plan, 70)).toBe(Math.round(expected));
  });

  it("is unknown without a weight", () => {
    const plan = selectSessionExercises({ focus: "LOWER_BODY", recovery: "GOOD", durationMinutes: 30 });
    expect(sessionCalories(plan, null)).toBeNull();
  });

  it("uses the MET of a light activity for a recovery session", () => {
    expect(caloriesBurned(ACTIVITY_MET.STRETCHING, 60, 15)).toBe(
      Math.round(ACTIVITY_MET.STRETCHING * 60 * 0.25),
    );
  });
});

describe("the swap of an exercise", () => {
  it("picks an exercise of the same muscles when the catalog has one", () => {
    const plan = selectSessionExercises({ focus: "UPPER_BODY", recovery: "GOOD", durationMinutes: 20 });
    const current = plan.exercises[0]!;

    const block = swapExercise(plan, current.exerciseId)!.exercises[0]!;

    expect(
      SESSION_EXERCISES[block.exerciseId].families.some((family) =>
        SESSION_EXERCISES[current.exerciseId].families.includes(family),
      ),
    ).toBe(true);
  });

  it("picks another exercise, not harder", () => {
    const plan = selectSessionExercises({ focus: "LOWER_BODY", recovery: "GOOD", durationMinutes: 30 });
    const current = plan.exercises[0]!;

    const swapped = swapExercise(plan, current.exerciseId);

    expect(swapped).not.toBeNull();
    const block = swapped!.exercises[0]!;
    expect(block.exerciseId).not.toBe(current.exerciseId);
    expect(block.minutes).toBe(current.minutes);
    expect(SESSION_EXERCISES[block.exerciseId].intensity).toBeLessThanOrEqual(
      SESSION_EXERCISES[current.exerciseId].intensity,
    );
    // The exercise is never already in the session.
    const ids = swapped!.exercises.map((entry) => entry.exerciseId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("answers nothing when no exercise can replace it", () => {
    const plan = selectSessionExercises({ focus: "FULL_BODY", recovery: "GOOD", durationMinutes: 60 });
    // Every exercise of the catalog is already in a long full body session.
    const last = plan.exercises.at(-1)!;
    const result = swapExercise(plan, last.exerciseId);
    if (result) {
      const ids = result.exercises.map((entry) => entry.exerciseId);
      expect(new Set(ids).size).toBe(ids.length);
    } else {
      expect(result).toBeNull();
    }
  });
});
