import { describe, expect, it } from "vitest";

import {
  EXERCISE_CATALOGUE,
  EXERCISE_DIFFICULTIES,
  EXERCISE_EQUIPMENT,
  exerciseMetadataOf,
  exercisesOfFamily,
  isBodyweightOnly,
  MOVEMENT_PATTERNS,
} from "./catalogue";
import {
  EXERCISE_PROFILES,
  MUSCLE_CONTRIBUTIONS,
  MUSCLE_GROUP_FAMILY,
  SUPPORTED_EXERCISE_IDS,
} from "./exercises";

describe("the exercise catalogue", () => {
  it("describes every tracked exercise", () => {
    expect(Object.keys(EXERCISE_CATALOGUE).sort()).toEqual(
      [...SUPPORTED_EXERCISE_IDS].sort(),
    );

    for (const exerciseId of SUPPORTED_EXERCISE_IDS) {
      expect(exerciseMetadataOf(exerciseId).exerciseId).toBe(exerciseId);
    }
  });

  it("tracks the eight exercises of the first phase", () => {
    for (const exerciseId of [
      "GLUTE_BRIDGE",
      "HIP_HINGE",
      "CALF_RAISE",
      "WALL_SIT",
      "SIT_UP",
      "SUPERMAN",
      "KNEE_PUSH_UP",
      "LATERAL_RAISE",
    ] as const) {
      expect(SUPPORTED_EXERCISE_IDS).toContain(exerciseId);
      expect(EXERCISE_PROFILES[exerciseId].version).toBe(
        `${exerciseId.toLowerCase().replaceAll("_", "-")}-v1`,
      );
    }
  });

  it("tracks the eight exercises of the second phase", () => {
    for (const exerciseId of [
      "TRICEP_DIP",
      "INVERTED_ROW",
      "SINGLE_LEG_GLUTE_BRIDGE",
      "FARMER_CARRY",
      "TORSO_TWIST",
      "JUMPING_JACK",
      "HIGH_KNEES",
      "PLANK_SHOULDER_TAP",
    ] as const) {
      expect(SUPPORTED_EXERCISE_IDS).toContain(exerciseId);
      expect(EXERCISE_PROFILES[exerciseId].version).toBe(
        `${exerciseId.toLowerCase().replaceAll("_", "-")}-v1`,
      );
    }
  });

  it("fills every movement pattern of the catalogue", () => {
    const patterns = new Set(
      Object.values(EXERCISE_CATALOGUE).map((metadata) => metadata.pattern),
    );

    for (const pattern of MOVEMENT_PATTERNS) {
      expect(patterns, pattern).toContain(pattern);
    }
  });

  it("marks the fast exercises with the fast cadence", () => {
    expect(EXERCISE_PROFILES.JUMPING_JACK.cadence).toBe("FAST");
    expect(EXERCISE_PROFILES.HIGH_KNEES.cadence).toBe("FAST");
    expect(EXERCISE_PROFILES.SQUAT.cadence).toBe("SLOW");
    expect(EXERCISE_PROFILES.PLANK.cadence).toBe("SLOW");
  });

  it("keeps the cardio exercises in the cardio family", () => {
    expect(EXERCISE_CATALOGUE.JUMPING_JACK.families).toEqual(["CARDIO"]);
    expect(EXERCISE_CATALOGUE.HIGH_KNEES.families).toEqual(["CARDIO"]);
  });

  it("gives every exercise a known difficulty and known equipment", () => {
    for (const metadata of Object.values(EXERCISE_CATALOGUE)) {
      expect(EXERCISE_DIFFICULTIES).toContain(metadata.difficulty);

      for (const item of [...metadata.equipment, ...metadata.optionalEquipment]) {
        expect(EXERCISE_EQUIPMENT).toContain(item);
      }

      // An item is either required or optional, never both.
      for (const item of metadata.equipment) {
        expect(metadata.optionalEquipment).not.toContain(item);
      }
    }
  });

  it("gives every exercise one main muscle and contributions in (0, 1]", () => {
    for (const metadata of Object.values(EXERCISE_CATALOGUE)) {
      const contributions = Object.values(metadata.muscles);
      const largest = Math.max(...contributions);

      expect(contributions.length).toBeGreaterThan(0);
      expect(contributions.filter((value) => value === largest)).toHaveLength(1);

      for (const value of contributions) {
        expect(value).toBeGreaterThan(0);
        expect(value).toBeLessThanOrEqual(1);
      }
    }
  });

  it("files every muscle group under a family", () => {
    for (const metadata of Object.values(EXERCISE_CATALOGUE)) {
      for (const muscle of Object.keys(metadata.muscles)) {
        expect(MUSCLE_GROUP_FAMILY[muscle], muscle).toBeDefined();
      }
    }
  });

  it("names the family of the main muscle first", () => {
    for (const metadata of Object.values(EXERCISE_CATALOGUE)) {
      const [main] = Object.entries(metadata.muscles).reduce((best, current) =>
        current[1] > best[1] ? current : best,
      );

      expect(metadata.families[0], metadata.exerciseId).toBe(MUSCLE_GROUP_FAMILY[main]);
    }
  });

  it("is the source of the muscle contributions of the load", () => {
    for (const exerciseId of SUPPORTED_EXERCISE_IDS) {
      expect(MUSCLE_CONTRIBUTIONS[exerciseId]).toEqual(
        EXERCISE_CATALOGUE[exerciseId].muscles,
      );
    }
  });

  it("keys the copy by the id of the exercise", () => {
    expect(EXERCISE_CATALOGUE.WALL_SIT.nameKey).toBe("coach.exercise.WALL_SIT.name");
    expect(EXERCISE_CATALOGUE.WALL_SIT.descriptionKey).toBe(
      "coach.exercise.WALL_SIT.description",
    );
  });

  it("tells a bodyweight exercise from one that needs equipment", () => {
    expect(isBodyweightOnly("SQUAT")).toBe(true);
    // The mat of the plank is a comfort, not a requirement.
    expect(isBodyweightOnly("PLANK")).toBe(true);
    expect(isBodyweightOnly("WALL_SIT")).toBe(false);
    expect(isBodyweightOnly("BICEP_CURL")).toBe(false);
  });

  it("lists the exercises of a family in the order of the catalogue", () => {
    const lower = exercisesOfFamily("LOWER_BODY");

    expect(lower).toContain("SQUAT");
    expect(lower).toContain("CALF_RAISE");
    expect(lower).not.toContain("LATERAL_RAISE");
    expect(lower.indexOf("SQUAT")).toBeLessThan(lower.indexOf("CALF_RAISE"));
  });

  it("gives every exercise a movement pattern", () => {
    for (const metadata of Object.values(EXERCISE_CATALOGUE)) {
      expect(MOVEMENT_PATTERNS, metadata.exerciseId).toContain(metadata.pattern);
    }
  });
});
