import { describe, expect, it } from "vitest";

import {
  CAMERA_SETUP_STEPS,
  EXERCISE_GUIDES,
  guideOf,
} from "./guide";
import { EXERCISE_PROFILES } from "./exercises";
import { cameraFacingOfExercise } from "./camera";

describe("the guide of the exercises", () => {
  it("gives every tracked exercise a guide", () => {
    for (const exerciseId of Object.keys(EXERCISE_PROFILES)) {
      const guide = guideOf(
        exerciseId as keyof typeof EXERCISE_PROFILES,
      );

      expect(guide).not.toBeNull();
      expect(guide?.exerciseId).toBe(exerciseId);
    }
  });

  it("reads the camera of the exercise from the profile", () => {
    for (const exerciseId of Object.keys(EXERCISE_PROFILES) as (
      | keyof typeof EXERCISE_PROFILES
    )[]) {
      expect(EXERCISE_GUIDES[exerciseId].cameraFacing).toBe(
        cameraFacingOfExercise(exerciseId),
      );
    }
  });

  it("shows exactly the mistakes the coach corrects", () => {
    for (const exerciseId of Object.keys(EXERCISE_PROFILES) as (
      | keyof typeof EXERCISE_PROFILES
    )[]) {
      expect(EXERCISE_GUIDES[exerciseId].mistakeCueIds).toEqual(
        EXERCISE_PROFILES[exerciseId].formRules.map((rule) => rule.id),
      );
    }
  });

  it("names the start and the bottom of the movement per exercise", () => {
    expect(EXERCISE_GUIDES.SQUAT.startCueId).toBe("SQUAT.start");
    expect(EXERCISE_GUIDES.SQUAT.bottomCueId).toBe("SQUAT.bottom");
    expect(EXERCISE_GUIDES.PLANK.startCueId).toBe("PLANK.start");
  });

  it("orders the steps of the camera from the distance to the stability", () => {
    expect(CAMERA_SETUP_STEPS).toEqual([
      "distance",
      "light",
      "framing",
      "steady",
    ]);
  });
});
