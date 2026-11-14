import { describe, expect, it } from "vitest";

import { createTracker } from "./tracker";
import { replayFixture } from "./fixtures";
import type { TrackingResult } from "./tracker";

/**
 * Run a fixture through the tracker and collect the results.
 */
function run(
  name: Parameters<typeof replayFixture>[0],
  exerciseId: "SQUAT" = "SQUAT",
): TrackingResult[] {
  const tracker = createTracker(exerciseId);
  const results: TrackingResult[] = [];

  replayFixture(name, (landmarks, timestampMs) => {
    results.push(tracker.process(landmarks, timestampMs));
  });

  return results;
}

/**
 * The rules that fired during a fixture.
 */
function firedRules(results: TrackingResult[]): string[] {
  return results
    .map((result) => result.feedback?.ruleId)
    .filter((ruleId): ruleId is string => typeof ruleId === "string");
}

describe("the squat tracker", () => {
  it("counts one repetition for a full squat", () => {
    const results = run("valid_squat");

    expect(results.at(-1)?.reps).toBe(1);
  });

  it("counts a full squat as a valid repetition", () => {
    const results = run("valid_squat");

    expect(results.at(-1)?.validReps).toBe(1);
  });

  it("does not count a shallow squat as a repetition", () => {
    const results = run("shallow_squat");

    expect(results.at(-1)?.reps).toBe(0);
  });

  it("explains a shallow squat instead of staying silent", () => {
    const results = run("shallow_squat");

    expect(firedRules(results)).toContain("coach_insufficient_depth");
  });

  it("does not count a movement that happened before the first repetition", () => {
    const results = run("movement_before_the_first_rep");

    expect(results.at(-1)?.reps).toBe(0);
  });

  it("counts a squat that pauses at the bottom", () => {
    const results = run("pause_at_the_bottom");

    expect(results.at(-1)?.reps).toBe(1);
    expect(results.at(-1)?.validReps).toBe(1);
  });

  it("detects the knees collapsing towards each other", () => {
    const results = run("knee_alignment_squat");

    expect(firedRules(results)).toContain("squat_knee_alignment");
  });

  it("detects a torso that leans too far forward", () => {
    const results = run("leaning_squat");

    expect(firedRules(results)).toContain("squat_excessive_lean");
  });

  it("rejects a pose whose landmarks are not visible", () => {
    const results = run("partial_visibility");

    expect(results.every((result) => result.quality === "LOW_CONFIDENCE")).toBe(
      true,
    );
  });

  it("does not count a repetition while the body is out of frame", () => {
    const results = run("leaving_the_frame");

    expect(results.at(-1)?.reps).toBe(0);
  });

  it("does not count repetitions when the threshold is crossed again and again", () => {
    const results = run("repeated_noisy_threshold");

    expect(results.at(-1)?.reps).toBe(0);
  });

  it("never speaks a correction from a single frame", () => {
    const results = run("valid_squat");

    // A valid squat must not trigger a correction at all.
    expect(firedRules(results)).toEqual([]);
  });

  it("reports the progress of the movement", () => {
    const results = run("valid_squat");

    expect(Math.max(...results.map((result) => result.progress))).toBeGreaterThan(
      0.9,
    );
  });

  it("walks through the phases of the movement", () => {
    const results = run("valid_squat");
    const phases = [...new Set(results.map((result) => result.phase))];

    expect(phases).toContain("DESCENDING");
    expect(phases).toContain("BOTTOM");
    expect(phases).toContain("ASCENDING");
  });

  it("counts the repetitions of a session", () => {
    const tracker = createTracker("SQUAT");

    replayFixture("valid_squat", (landmarks, timestampMs) => {
      tracker.process(landmarks, timestampMs);
    });

    replayFixture("valid_squat", (landmarks, timestampMs) => {
      tracker.process(landmarks, timestampMs + 10_000);
    });

    expect(tracker.reps()).toHaveLength(2);
  });

  it("forgets everything on reset", () => {
    const tracker = createTracker("SQUAT");

    replayFixture("valid_squat", (landmarks, timestampMs) => {
      tracker.process(landmarks, timestampMs);
    });

    tracker.reset();

    expect(tracker.reps()).toHaveLength(0);
    expect(tracker.formIssueCounts()).toEqual([]);
  });
});

describe("the fast squat", () => {
  it("warns about the tempo after two fast repetitions in a row", () => {
    const tracker = createTracker("SQUAT");
    const rules: string[] = [];

    const collect = (offsetMs: number) => {
      replayFixture("fast_squat", (landmarks, timestampMs) => {
        const result = tracker.process(landmarks, timestampMs + offsetMs);

        if (result.feedback) {
          rules.push(result.feedback.ruleId);
        }
      });
    };

    collect(0);
    collect(10_000);

    expect(rules).toContain("coach_too_fast");
  });
});
