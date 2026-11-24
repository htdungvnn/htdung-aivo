import { describe, expect, it } from "vitest";

import { cameraSetupOf } from "./camera-setup";
import { EXERCISE_PROFILES } from "./exercises";
import { cameraFacingOfExercise } from "./camera";

describe("the setup of the camera", () => {
  it("gives every tracked exercise a setup", () => {
    for (const exerciseId of Object.keys(EXERCISE_PROFILES) as (
      | keyof typeof EXERCISE_PROFILES
    )[]) {
      const setup = cameraSetupOf(exerciseId);

      expect(setup).not.toBeNull();
      expect(setup?.exerciseId).toBe(exerciseId);
    }
  });

  it("reads the camera of the exercise from the profile", () => {
    const setup = cameraSetupOf("SQUAT");

    expect(setup?.cameraFacing).toBe(cameraFacingOfExercise("SQUAT"));
    expect(setup?.cameraFacing).toBe("back");
  });

  it("reads the angles of the exercise from the profile", () => {
    const setup = cameraSetupOf("SQUAT");

    expect(setup?.preferredCameraView).toBe("LEFT_SIDE");
    expect(setup?.supportedCameraViews).toEqual(
      EXERCISE_PROFILES.SQUAT.supportedCameraViews,
    );
  });

  it("carries the steps of the setup of the camera", () => {
    expect(cameraSetupOf("SQUAT")?.steps).toEqual([
      "distance",
      "light",
      "framing",
      "steady",
    ]);
  });

  it("has no setup for an exercise the coach does not track", () => {
    expect(cameraSetupOf("NOT_AN_EXERCISE" as never)).toBeNull();
  });
});
