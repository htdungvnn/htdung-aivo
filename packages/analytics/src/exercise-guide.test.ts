import { describe, expect, it } from "vitest";

import { EXERCISE_CATALOGUE } from "@aivo/coach-content";

import {
  exerciseTargetMuscles,
  MINIMUM_TARGET_SHARE,
  TARGET_MUSCLE_COUNT,
} from "./exercise-guide";

/**
 * The muscle targets of an exercise.
 *
 * The shares come from the catalogue of the exercises, so a test that reads
 * the catalogue proves that the guide never contradicts the exercise
 * picker.
 */
describe("the muscle targets of an exercise", () => {
  it("adds the shares of an exercise up to one", () => {
    const targets = exerciseTargetMuscles("SQUAT");

    expect(targets.length).toBeGreaterThan(0);

    const total = targets.reduce((sum, target) => sum + target.share, 0);

    expect(total).toBeCloseTo(1, 5);
  });

  it("puts the main muscle of the exercise first", () => {
    const targets = exerciseTargetMuscles("SQUAT");

    expect(targets[0]?.muscleGroup).toBe("quadriceps");
  });

  it("never shows more than the muscles of the headline", () => {
    for (const exerciseId of Object.keys(EXERCISE_CATALOGUE) as (
      | keyof typeof EXERCISE_CATALOGUE
    )[]) {
      const targets = exerciseTargetMuscles(exerciseId);

      expect(targets.length).toBeLessThanOrEqual(TARGET_MUSCLE_COUNT);
      expect(targets.length).toBeGreaterThan(0);
    }
  });

  it("never shows a muscle below the minimum share", () => {
    for (const exerciseId of Object.keys(EXERCISE_CATALOGUE) as (
      | keyof typeof EXERCISE_CATALOGUE
    )[]) {
      for (const target of exerciseTargetMuscles(exerciseId)) {
        expect(target.share).toBeGreaterThanOrEqual(MINIMUM_TARGET_SHARE);
      }
    }
  });

  it("sorts the muscles by their share", () => {
    for (const exerciseId of Object.keys(EXERCISE_CATALOGUE) as (
      | keyof typeof EXERCISE_CATALOGUE
    )[]) {
      const targets = exerciseTargetMuscles(exerciseId);

      const shares = targets.map((target) => target.share);

      expect(shares).toEqual([...shares].sort((left, right) => right - left));
    }
  });

  it("has no muscle for an exercise the coach does not track", () => {
    expect(
      exerciseTargetMuscles("NOT_AN_EXERCISE" as never),
    ).toEqual([]);
  });
});
