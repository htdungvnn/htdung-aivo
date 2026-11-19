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
  age: "BASIC_PROFILE",
  physiologicalProfile: "BASIC_PROFILE",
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

/**
 * The answers a step must hold before the user may continue.
 *
 * Every required field of the server is asked by one step. The session
 * duration is not required by the server, but the step asks it with the days
 * (spec: both answers of the step), so the user continues with both.
 */
const STEP_EXTRA_REQUIRED: Partial<
  Record<OnboardingStep, readonly (keyof OnboardingProfile)[]>
> = {
  WORKOUT_FREQUENCY: ["workoutDurationMinutes"],
};

/**
 * The fields a step must have answered before the user continues.
 */
export function requiredFieldsOfStep(
  step: OnboardingStep,
): (keyof OnboardingProfile)[] {
  const fields = (
    Object.keys(REQUIRED_FIELD_STEP) as RequiredField[]
  ).filter((field) => REQUIRED_FIELD_STEP[field] === step);

  return [...fields, ...(STEP_EXTRA_REQUIRED[step] ?? [])].filter(
    (field) => field !== "units",
  );
}

/**
 * Whether the user may continue from a step.
 *
 * The rule is shared, so the Web and the Mobile client enable the continue
 * button at the same moment. The units are never checked: the screen shows
 * them as chosen.
 */
export function isStepComplete(
  step: OnboardingStep,
  profile: OnboardingProfile,
): boolean {
  return requiredFieldsOfStep(step).every((field) => {
    const value = profile[field];
    return value !== undefined && value !== null;
  });
}

/**
 * The value a numeric answer starts from.
 *
 * An unanswered field shows these as a placeholder, and the first press of
 * the stepper starts from them instead of from the lowest allowed value.
 * They are stored units (centimeters, kilograms): the shown value is never
 * saved until the user presses a button or types.
 */
export const TYPICAL_ANSWERS = {
  age: 30,
  heightCm: 165,
  weightKg: 60,
} as const;
