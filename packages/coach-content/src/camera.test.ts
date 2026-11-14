import { describe, expect, it } from "vitest";

import {
  cameraFacingOfExercise,
  cameraFacingOfView,
  cameraFacingWarning,
  isFrontCameraRecommended,
} from "./camera";

describe("the camera of a coach view", () => {
  it("reads a front view with the front camera", () => {
    expect(cameraFacingOfView("FRONT")).toBe("front");
    expect(cameraFacingOfView("FRONT_DIAGONAL")).toBe("front");
  });

  it("reads a side view with the back camera", () => {
    expect(cameraFacingOfView("LEFT_SIDE")).toBe("back");
    expect(cameraFacingOfView("RIGHT_SIDE")).toBe("back");
  });
});

describe("the camera of an exercise", () => {
  it("opens the front camera for the exercises that are tracked from the front", () => {
    expect(cameraFacingOfExercise("BICEP_CURL")).toBe("front");
    expect(cameraFacingOfExercise("SHOULDER_PRESS")).toBe("front");
  });

  it("opens the back camera for the exercises that are tracked from the side", () => {
    expect(cameraFacingOfExercise("SQUAT")).toBe("back");
    expect(cameraFacingOfExercise("LUNGE")).toBe("back");
    expect(cameraFacingOfExercise("PUSH_UP")).toBe("back");
    expect(cameraFacingOfExercise("PLANK")).toBe("back");
  });

  it("recommends the front camera for the exercises of the front", () => {
    expect(isFrontCameraRecommended("BICEP_CURL")).toBe(true);
    expect(isFrontCameraRecommended("SHOULDER_PRESS")).toBe(true);
  });

  it("does not recommend the front camera for the exercises of the side", () => {
    expect(isFrontCameraRecommended("SQUAT")).toBe(false);
    expect(isFrontCameraRecommended("LUNGE")).toBe(false);
    expect(isFrontCameraRecommended("PUSH_UP")).toBe(false);
    expect(isFrontCameraRecommended("PLANK")).toBe(false);
  });
});

describe("the warning of a camera", () => {
  it("warns when the front camera looks at an exercise of the side", () => {
    expect(cameraFacingWarning("SQUAT", "front")).toBe("cameraSideViewExpected");
    expect(cameraFacingWarning("LUNGE", "front")).toBe("cameraSideViewExpected");
    expect(cameraFacingWarning("PUSH_UP", "front")).toBe("cameraSideViewExpected");
    expect(cameraFacingWarning("PLANK", "front")).toBe("cameraSideViewExpected");
  });

  it("stays quiet when the camera is the recommended one", () => {
    expect(cameraFacingWarning("SQUAT", "back")).toBeNull();
    expect(cameraFacingWarning("BICEP_CURL", "front")).toBeNull();
    expect(cameraFacingWarning("SHOULDER_PRESS", "front")).toBeNull();
  });

  it("warns when the back camera looks at an exercise of the front", () => {
    expect(cameraFacingWarning("BICEP_CURL", "back")).toBe(
      "cameraFrontViewExpected",
    );
    expect(cameraFacingWarning("SHOULDER_PRESS", "back")).toBe(
      "cameraFrontViewExpected",
    );
  });
});
