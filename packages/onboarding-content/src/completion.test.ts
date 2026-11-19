import { describe, expect, it } from "vitest";

import type { OnboardingProfile } from "@aivo/types";

import {
  isStepComplete,
  missingAnswers,
  TYPICAL_ANSWERS,
  withShownDefaults,
} from "./completion";

/** The answers of the screenshot: everything but the units. */
const ANSWERED: OnboardingProfile = {
  primaryGoal: "IMPROVE_FITNESS",
  age: 30,
  physiologicalProfile: "FEMALE",
  heightCm: 186,
  weightKg: 86,
  activityLevel: "LIGHTLY_ACTIVE",
  trainingExperience: "OCCASIONAL",
  workoutDaysPerWeek: 3,
  workoutDurationMinutes: 30,
  nutritionStyle: "BALANCED",
} as OnboardingProfile;

describe("the defaults the screen shows as chosen", () => {
  it("saves the metric units the screen shows as selected", () => {
    // The units of the screen read "METRIC" until the user taps another
    // option, so a user who keeps it has chosen it.
    expect(withShownDefaults(ANSWERED).units).toBe("METRIC");
  });

  it("never overrides a choice of the user", () => {
    expect(withShownDefaults({ ...ANSWERED, units: "IMPERIAL" }).units).toBe(
      "IMPERIAL",
    );
  });

  it("never invents an answer the screen does not show", () => {
    const defaults = withShownDefaults({});

    expect(defaults).toEqual({ units: "METRIC" });
  });
});

describe("the answers still missing before the plan", () => {
  it("is empty once the shown defaults are saved", () => {
    expect(missingAnswers(withShownDefaults(ANSWERED))).toEqual([]);
  });

  it("names the units, which used to block the plan without a word", () => {
    expect(missingAnswers(ANSWERED)).toEqual([
      { field: "units", step: "BASIC_PROFILE" },
    ]);
  });

  it("points every missing answer at the step that asks it, in the order of the flow", () => {
    expect(missingAnswers({ heightCm: 186 } as OnboardingProfile)).toEqual([
      { field: "primaryGoal", step: "PRIMARY_GOAL" },
      { field: "units", step: "BASIC_PROFILE" },
      { field: "age", step: "BASIC_PROFILE" },
      { field: "physiologicalProfile", step: "BASIC_PROFILE" },
      { field: "weightKg", step: "BODY_PROFILE" },
      { field: "activityLevel", step: "ACTIVITY_LEVEL" },
      { field: "trainingExperience", step: "TRAINING_EXPERIENCE" },
      { field: "workoutDaysPerWeek", step: "WORKOUT_FREQUENCY" },
    ]);
  });
});

describe("the age and the sex of the nutrition model", () => {
  it("lists them as missing, on the step that asks them", () => {
    const { age: _age, physiologicalProfile: _sex, ...rest } = ANSWERED;

    expect(missingAnswers(withShownDefaults(rest as OnboardingProfile))).toEqual([
      { field: "age", step: "BASIC_PROFILE" },
      { field: "physiologicalProfile", step: "BASIC_PROFILE" },
    ]);
  });
});

describe("isStepComplete", () => {
  it("needs the age and the sex on the basic profile step", () => {
    expect(isStepComplete("BASIC_PROFILE", {})).toBe(false);
    expect(isStepComplete("BASIC_PROFILE", { age: 30 })).toBe(false);
    expect(
      isStepComplete("BASIC_PROFILE", { physiologicalProfile: "MALE" }),
    ).toBe(false);
    expect(
      isStepComplete("BASIC_PROFILE", { age: 30, physiologicalProfile: "MALE" }),
    ).toBe(true);
  });

  it("needs the height and the weight on the body step", () => {
    expect(isStepComplete("BODY_PROFILE", { heightCm: 170 })).toBe(false);
    expect(isStepComplete("BODY_PROFILE", { weightKg: 60 })).toBe(false);
    expect(
      isStepComplete("BODY_PROFILE", { heightCm: 170, weightKg: 60 }),
    ).toBe(true);
  });

  it("needs the days and the duration on the frequency step", () => {
    expect(isStepComplete("WORKOUT_FREQUENCY", { workoutDaysPerWeek: 3 })).toBe(
      false,
    );
    expect(
      isStepComplete("WORKOUT_FREQUENCY", { workoutDurationMinutes: 30 }),
    ).toBe(false);
    expect(
      isStepComplete("WORKOUT_FREQUENCY", {
        workoutDaysPerWeek: 3,
        workoutDurationMinutes: 30,
      }),
    ).toBe(true);
  });

  it("needs the choice of a single choice step", () => {
    expect(isStepComplete("PRIMARY_GOAL", {})).toBe(false);
    expect(isStepComplete("PRIMARY_GOAL", { primaryGoal: "LOSE_FAT" })).toBe(true);
    expect(isStepComplete("ACTIVITY_LEVEL", {})).toBe(false);
    expect(isStepComplete("TRAINING_EXPERIENCE", {})).toBe(false);
  });

  it("never blocks a step that asks nothing required", () => {
    for (const step of [
      "WELCOME",
      "WORKOUT_LOCATION",
      "NUTRITION_INTRO",
      "NUTRITION_STYLE",
      "LIFESTYLE",
      "REVIEW",
    ] as const) {
      expect(isStepComplete(step, {})).toBe(true);
    }
  });
});

describe("TYPICAL_ANSWERS", () => {
  it("sits inside the supported ranges", () => {
    expect(TYPICAL_ANSWERS.heightCm).toBe(165);
    expect(TYPICAL_ANSWERS.weightKg).toBe(60);
    expect(TYPICAL_ANSWERS.age).toBeGreaterThanOrEqual(13);
  });
});
