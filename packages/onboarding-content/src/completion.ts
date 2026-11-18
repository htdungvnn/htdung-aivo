import type { OnboardingProfile, OnboardingStep } from "@aivo/types";
import { REQUIRED_PROFILE_FIELDS, missingRequiredFields } from "@aivo/validation";

/**
 * The completion of the onboarding.
 *
 * The server refuses to build the plan while a required answer is missing
 * (`ONBOARDING_INCOMPLETE`). The clients use the same rule, from
 * `@aivo/validation`, to say which answer is missing before the user asks for
 * the plan, so the server stays the authority and the user is never stuck on
 * an error that names nothing.
 */

/** A required field of the profile. */
export type RequiredField = (typeof REQUIRED_PROFILE_FIELDS)[number];

/** The step of the flow that asks every required field. */
export const REQUIRED_FIELD_STEP: Record<RequiredField, OnboardingStep> = {
  primaryGoal: "PRIMARY_GOAL",
  units: "BASIC_PROFILE",
  heightCm: "BODY_PROFILE",
  weightKg: "BODY_PROFILE",
  activityLevel: "ACTIVITY_LEVEL",
  trainingExperience: "TRAINING_EXPERIENCE",
  workoutDaysPerWeek: "WORKOUT_FREQUENCY",
};

/**
 * The answers the screens show as already chosen.
 *
 * The units read "METRIC" until the user taps another option. A user who
 * keeps the shown choice has chosen it, so it is saved with the answers.
 * Without it the server never received the units, and every user who kept
 * the default was refused at the last step.
 *
 * A choice of the user is never overridden, and no other answer is invented.
 */
export function withShownDefaults(profile: OnboardingProfile): OnboardingProfile {
  return {
    ...profile,
    units: profile.units ?? "METRIC",
  };
}

/** A missing answer and the step that asks it. */
export type MissingAnswer = {
  field: RequiredField;
  step: OnboardingStep;
};

/**
 * The required answers still missing, in the order of the flow.
 *
 * The rule is the one of the server: the plan can be built when the list is
 * empty.
 */
export function missingAnswers(profile: OnboardingProfile): MissingAnswer[] {
  const missing = new Set(missingRequiredFields(profile));

  return REQUIRED_PROFILE_FIELDS.filter((field) => missing.has(field)).map(
    (field) => ({ field, step: REQUIRED_FIELD_STEP[field] }),
  );
}
