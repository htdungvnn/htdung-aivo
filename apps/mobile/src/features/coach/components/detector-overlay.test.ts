import { describe, expect, it } from "vitest";

import {
  detectorSkeletonOptions,
  jointsOfExercise,
  jointsOfRule,
  type DetectorOverlayTheme,
} from "./detector-overlay";

const THEME: DetectorOverlayTheme = {
  good: "#B7F34A",
  focus: "#D4F794",
  warning: "#F2726F",
  lineWidth: 4,
  jointRadius: 5,
};

describe("the live detector of the coach", () => {
  it("draws the body in the good color when nothing is broken", () => {
    const options = detectorSkeletonOptions(
      { exerciseId: "SQUAT", activeRuleIds: [], isConfident: true },
      THEME,
    );

    expect(options.color).toBe(THEME.good);
  });

  it("draws the joints the exercise measures", () => {
    const options = detectorSkeletonOptions(
      { exerciseId: "SQUAT", activeRuleIds: [], isConfident: true },
      THEME,
    );

    expect(options.joints?.leftKnee).toBeDefined();
    expect(options.joints?.rightKnee).toBeDefined();
    expect(options.joints?.leftKnee?.color).toBe(THEME.focus);
  });

  it("turns the joints of a broken rule red", () => {
    const options = detectorSkeletonOptions(
      {
        exerciseId: "SQUAT",
        activeRuleIds: ["squat_knee_alignment"],
        isConfident: true,
      },
      THEME,
    );

    expect(options.joints?.leftKnee?.color).toBe(THEME.warning);
    expect(options.joints?.rightKnee?.color).toBe(THEME.warning);
  });

  it("leaves the joints of another rule alone", () => {
    const options = detectorSkeletonOptions(
      {
        exerciseId: "SQUAT",
        activeRuleIds: ["squat_knee_alignment"],
        isConfident: true,
      },
      THEME,
    );

    expect(options.joints?.leftHip?.color).toBe(THEME.focus);
  });

  it("warns when the body is not visible enough to be measured", () => {
    const options = detectorSkeletonOptions(
      { exerciseId: "SQUAT", activeRuleIds: [], isConfident: false },
      THEME,
    );

    expect(options.color).toBe(THEME.warning);
  });

  it("knows the joints of every rule", () => {
    expect(jointsOfRule("squat_knee_alignment")).toEqual([
      "leftKnee",
      "rightKnee",
    ]);
    expect(jointsOfRule("a_rule_that_does_not_exist")).toEqual([]);
  });

  it("knows the joints of every exercise", () => {
    expect(jointsOfExercise("SQUAT")).toContain("leftKnee");
    expect(jointsOfExercise("BICEP_CURL")).toContain("leftElbow");
  });
});
