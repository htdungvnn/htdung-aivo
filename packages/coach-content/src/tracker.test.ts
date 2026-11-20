import { describe, expect, it } from "vitest";

import { createTracker } from "./tracker";
import { replayFixture } from "./fixtures";
import type { TrackingResult } from "./tracker";
import type { ExerciseId } from "@aivo/types";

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

/**
 * Replay a fixture through the tracker of any exercise.
 */
function runExercise(
  name: Parameters<typeof replayFixture>[0],
  exerciseId: ExerciseId,
): TrackingResult[] {
  const tracker = createTracker(exerciseId);
  const results: TrackingResult[] = [];

  replayFixture(name, (landmarks, timestampMs) => {
    results.push(tracker.process(landmarks, timestampMs));
  });

  return results;
}

describe("the exercises of the first phase", () => {
  const cases: {
    exerciseId: ExerciseId;
    valid: Parameters<typeof replayFixture>[0];
    faults: { fixture: Parameters<typeof replayFixture>[0]; rule: string }[];
  }[] = [
    {
      exerciseId: "GLUTE_BRIDGE",
      valid: "valid_glute_bridge",
      faults: [{ fixture: "uneven_glute_bridge", rule: "glute_bridge_uneven_hips" }],
    },
    {
      exerciseId: "HIP_HINGE",
      valid: "valid_hip_hinge",
      faults: [{ fixture: "squatting_hip_hinge", rule: "hip_hinge_squatting" }],
    },
    {
      exerciseId: "CALF_RAISE",
      valid: "valid_calf_raise",
      faults: [
        { fixture: "uneven_calf_raise", rule: "calf_raise_uneven" },
        { fixture: "bent_knees_calf_raise", rule: "calf_raise_bent_knees" },
      ],
    },
    {
      exerciseId: "WALL_SIT",
      valid: "valid_wall_sit",
      faults: [
        { fixture: "high_wall_sit", rule: "wall_sit_too_high" },
        { fixture: "leaning_wall_sit", rule: "wall_sit_leaning_forward" },
      ],
    },
    {
      exerciseId: "SIT_UP",
      valid: "valid_sit_up",
      faults: [{ fixture: "straight_legs_sit_up", rule: "sit_up_straight_legs" }],
    },
    {
      exerciseId: "SUPERMAN",
      valid: "valid_superman",
      faults: [{ fixture: "high_superman", rule: "superman_too_high" }],
    },
    {
      exerciseId: "KNEE_PUSH_UP",
      valid: "valid_knee_push_up",
      faults: [{ fixture: "bent_hips_knee_push_up", rule: "knee_push_up_hip_bend" }],
    },
    {
      exerciseId: "LATERAL_RAISE",
      valid: "valid_lateral_raise",
      faults: [
        { fixture: "uneven_lateral_raise", rule: "lateral_raise_asymmetry" },
        { fixture: "high_lateral_raise", rule: "lateral_raise_too_high" },
      ],
    },
    {
      exerciseId: "TRICEP_DIP",
      valid: "valid_tricep_dip",
      faults: [{ fixture: "leaning_tricep_dip", rule: "tricep_dip_leaning_forward" }],
    },
    {
      exerciseId: "INVERTED_ROW",
      valid: "valid_inverted_row",
      faults: [
        { fixture: "uneven_inverted_row", rule: "inverted_row_asymmetry" },
      ],
    },
    {
      exerciseId: "SINGLE_LEG_GLUTE_BRIDGE",
      valid: "valid_single_leg_glute_bridge",
      faults: [
        {
          fixture: "uneven_single_leg_glute_bridge",
          rule: "single_leg_glute_bridge_uneven_hips",
        },
      ],
    },
    {
      exerciseId: "FARMER_CARRY",
      valid: "valid_farmer_carry",
      faults: [{ fixture: "leaning_farmer_carry", rule: "farmer_carry_leaning" }],
    },
    {
      exerciseId: "TORSO_TWIST",
      valid: "valid_torso_twist",
      faults: [],
    },
    {
      exerciseId: "JUMPING_JACK",
      valid: "valid_jumping_jack",
      faults: [{ fixture: "uneven_jumping_jack", rule: "jumping_jack_asymmetry" }],
    },
    {
      exerciseId: "HIGH_KNEES",
      valid: "valid_high_knees",
      faults: [{ fixture: "leaning_high_knees", rule: "high_knees_leaning_back" }],
    },
    {
      exerciseId: "PLANK_SHOULDER_TAP",
      valid: "valid_plank_shoulder_tap",
      faults: [
        {
          fixture: "sagging_plank_shoulder_tap",
          rule: "plank_shoulder_tap_hip_sagging",
        },
      ],
    },
  ];

  for (const { exerciseId, valid, faults } of cases) {
    describe(exerciseId, () => {
      it("counts one valid repetition or hold for a correct movement", () => {
        const results = runExercise(valid, exerciseId);

        expect(results.at(-1)?.reps).toBe(1);
        expect(results.at(-1)?.validReps).toBe(1);
      });

      it("does not correct a correct movement", () => {
        expect(firedRules(runExercise(valid, exerciseId))).toEqual([]);
      });

      for (const { fixture, rule } of faults) {
        it(`detects ${rule}`, () => {
          expect(firedRules(runExercise(fixture, exerciseId))).toContain(rule);
        });
      }
    });
  }

  it("holds a wall sit and a superman instead of counting repetitions", () => {
    const wallSit = runExercise("valid_wall_sit", "WALL_SIT");
    const superman = runExercise("valid_superman", "SUPERMAN");

    expect(wallSit.some((result) => result.phase === "HOLDING")).toBe(true);
    expect(superman.some((result) => result.phase === "HOLDING")).toBe(true);
  });

  it("does not count the user lying down as a repetition of a floor exercise", () => {
    for (const exerciseId of ["GLUTE_BRIDGE", "SIT_UP", "KNEE_PUSH_UP"] as const) {
      expect(runExercise("lying_down", exerciseId).at(-1)?.reps, exerciseId).toBe(0);
    }
  });

  it("does not count the user standing up as a hold of a floor exercise", () => {
    expect(runExercise("lying_down", "SUPERMAN").at(-1)?.reps).toBe(0);
  });

  it("does not count a squat as a glute bridge, nor a sit-up as a glute bridge", () => {
    expect(runExercise("valid_squat", "GLUTE_BRIDGE").at(-1)?.reps).toBe(0);
    expect(runExercise("valid_sit_up", "GLUTE_BRIDGE").at(-1)?.reps).toBe(0);
    expect(runExercise("valid_calf_raise", "HIP_HINGE").at(-1)?.reps).toBe(0);
  });
});

describe("the plank", () => {
  it("holds a straight plank filmed from the side and counts it on release", () => {
    const results = runExercise("valid_plank", "PLANK");

    expect(results.some((result) => result.phase === "HOLDING")).toBe(true);
    expect(results.at(-1)?.reps).toBe(1);
    expect(results.at(-1)?.validReps).toBe(1);
    expect(firedRules(results)).toEqual([]);
  });

  it("detects the hips sagging", () => {
    expect(firedRules(runExercise("sagging_plank", "PLANK"))).toContain(
      "plank_hip_sagging",
    );
  });

  it("never holds a plank while the user stands", () => {
    const results = runExercise("standing_still", "PLANK");

    expect(results.some((result) => result.phase === "HOLDING")).toBe(false);
    expect(results.at(-1)?.reps).toBe(0);
  });
});

describe("the push-up", () => {
  it("counts a push-up filmed from the side without a correction", () => {
    const results = runExercise("valid_push_up", "PUSH_UP");

    expect(results.at(-1)?.reps).toBe(1);
    expect(results.at(-1)?.validReps).toBe(1);
    expect(firedRules(results)).toEqual([]);
  });

  it("detects the hips sagging", () => {
    expect(firedRules(runExercise("sagging_push_up", "PUSH_UP"))).toContain(
      "push_up_sagging_hip",
    );
  });

  it("does not count the elbows bending while the user stands", () => {
    expect(runExercise("standing_elbow_bends", "PUSH_UP").at(-1)?.reps).toBe(0);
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
