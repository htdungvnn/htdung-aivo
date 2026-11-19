import { describe, expect, it } from "vitest";

import {
  MAX_AGE,
  MAX_HEIGHT_CM,
  MIN_AGE,
  ONBOARDING_STEPS,
  WORKOUT_DURATION_OPTIONS,
  missingRequiredFields,
  onboardingDraftRequestSchema,
  onboardingProfileSchema,
} from "./onboarding";

describe("ONBOARDING_STEPS", () => {
  it("starts with the welcome step and ends with the review", () => {
    expect(ONBOARDING_STEPS[0]).toBe("WELCOME");
    expect(ONBOARDING_STEPS[ONBOARDING_STEPS.length - 1]).toBe("REVIEW");
  });

  it("keeps the flow within the screen budget of the specification", () => {
    expect(ONBOARDING_STEPS.length).toBeLessThanOrEqual(12);
  });
});

describe("onboardingProfileSchema", () => {
  it("accepts an empty profile because the draft is saved step by step", () => {
    expect(onboardingProfileSchema.safeParse({}).success).toBe(true);
  });

  it("accepts a complete profile", () => {
    const result = onboardingProfileSchema.safeParse({
      primaryGoal: "LOSE_FAT",
      age: 28,
      units: "METRIC",
      heightCm: 172,
      weightKg: 78,
      activityLevel: "LIGHTLY_ACTIVE",
      trainingExperience: "REGULAR",
      workoutDaysPerWeek: 4,
      workoutDurationMinutes: 45,
    });
    expect(result.success).toBe(true);
  });

  it("rejects an age below the supported range", () => {
    expect(
      onboardingProfileSchema.safeParse({ age: MIN_AGE - 1 }).success,
    ).toBe(false);
  });

  it("rejects an age above the supported range", () => {
    expect(
      onboardingProfileSchema.safeParse({ age: MAX_AGE + 1 }).success,
    ).toBe(false);
  });

  it("rejects a height outside the supported range", () => {
    expect(
      onboardingProfileSchema.safeParse({ heightCm: MAX_HEIGHT_CM + 1 })
        .success,
    ).toBe(false);
    expect(onboardingProfileSchema.safeParse({ heightCm: 20 }).success).toBe(
      false,
    );
  });

  it("rejects an unknown enum value", () => {
    expect(
      onboardingProfileSchema.safeParse({ primaryGoal: "GET_MUSCULAR" })
        .success,
    ).toBe(false);
    expect(
      onboardingProfileSchema.safeParse({ activityLevel: "VERY_LAZY" }).success,
    ).toBe(false);
  });

  it("rejects a training frequency outside one to seven days", () => {
    expect(
      onboardingProfileSchema.safeParse({ workoutDaysPerWeek: 0 }).success,
    ).toBe(false);
    expect(
      onboardingProfileSchema.safeParse({ workoutDaysPerWeek: 8 }).success,
    ).toBe(false);
  });

  it("rejects an unsupported workout duration", () => {
    expect(
      onboardingProfileSchema.safeParse({ workoutDurationMinutes: 45 }).success,
    ).toBe(true);
    expect(
      onboardingProfileSchema.safeParse({ workoutDurationMinutes: 37 }).success,
    ).toBe(false);
  });

  it("rejects an over long free text entry", () => {
    expect(
      onboardingProfileSchema.safeParse({
        dietaryRestrictions: ["x".repeat(200)],
      }).success,
    ).toBe(false);
  });
});

describe("onboardingDraftRequestSchema", () => {
  it("accepts a draft with a current step", () => {
    const result = onboardingDraftRequestSchema.safeParse({
      currentStep: "BODY_PROFILE",
      profile: { heightCm: 172 },
    });
    expect(result.success).toBe(true);
  });

  it("rejects an unknown step", () => {
    const result = onboardingDraftRequestSchema.safeParse({
      currentStep: "UNKNOWN",
      profile: {},
    });
    expect(result.success).toBe(false);
  });

  it("rejects a draft without a profile", () => {
    expect(
      onboardingDraftRequestSchema.safeParse({ currentStep: "REVIEW" }).success,
    ).toBe(false);
  });
});

describe("missingRequiredFields", () => {
  it("reports nothing when the profile is complete", () => {
    expect(
      missingRequiredFields({
        primaryGoal: "LOSE_FAT",
        units: "METRIC",
        age: 28,
        physiologicalProfile: "FEMALE",
        heightCm: 172,
        weightKg: 78,
        activityLevel: "ACTIVE",
        trainingExperience: "BEGINNER",
        workoutDaysPerWeek: 3,
      }),
    ).toEqual([]);
  });

  it("requires the age and the physiological profile of the nutrition model", () => {
    const missing = missingRequiredFields({ primaryGoal: "LOSE_FAT" });

    expect(missing).toContain("age");
    expect(missing).toContain("physiologicalProfile");
  });

  it("reports the missing fields", () => {
    expect(missingRequiredFields({ primaryGoal: "LOSE_FAT" })).toContain(
      "heightCm",
    );
    expect(missingRequiredFields({ primaryGoal: "LOSE_FAT" })).toContain(
      "workoutDaysPerWeek",
    );
  });
});

describe("WORKOUT_DURATION_OPTIONS", () => {
  it("matches the durations offered in the specification", () => {
    expect([...WORKOUT_DURATION_OPTIONS]).toEqual([20, 30, 45, 60, 75]);
  });
});
