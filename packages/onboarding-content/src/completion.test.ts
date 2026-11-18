import { describe, expect, it } from "vitest";

import type { OnboardingProfile } from "@aivo/types";

import { missingAnswers, withShownDefaults } from "./completion";

/** The answers of the screenshot: everything but the units. */
const ANSWERED: OnboardingProfile = {
  primaryGoal: "IMPROVE_FITNESS",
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
      { field: "weightKg", step: "BODY_PROFILE" },
      { field: "activityLevel", step: "ACTIVITY_LEVEL" },
      { field: "trainingExperience", step: "TRAINING_EXPERIENCE" },
      { field: "workoutDaysPerWeek", step: "WORKOUT_FREQUENCY" },
    ]);
  });
});
