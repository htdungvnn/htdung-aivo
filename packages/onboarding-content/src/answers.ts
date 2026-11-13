import type { OnboardingProfile } from "@aivo/types";
import { formatHeight, formatWeight } from "@aivo/units";

import { EXPERIENCE_OPTIONS, GOAL_OPTIONS, NUTRITION_OPTIONS } from "./options";

/**
 * The pure answer helpers of the onboarding flow.
 *
 * They live outside the screen so the behaviour can be tested without a
 * renderer, and so the Web and the Mobile client describe the same answers in
 * the same way.
 */

/**
 * Add or remove a value from a list.
 */
export function toggleValue<T extends string>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((entry) => entry !== value)
    : [...values, value];
}

/** A row of the review summary. */
export type ReviewRow = {
  label: string;
  value: string | undefined;
};

/**
 * The summary of the answers shown on the review step.
 *
 * A missing answer stays undefined, so the client can render it as a dash and
 * the user can see what is still missing.
 */
export function reviewRows(profile: OnboardingProfile): ReviewRow[] {
  const units = profile.units ?? "METRIC";

  return [
    {
      label: "Your goal",
      value: GOAL_OPTIONS.find((o) => o.value === profile.primaryGoal)?.label,
    },
    {
      label: "Your start",
      value:
        profile.heightCm && profile.weightKg
          ? `${formatHeight(profile.heightCm, units)} · ${formatWeight(profile.weightKg, units)}`
          : undefined,
    },
    {
      label: "Training",
      value:
        profile.workoutDaysPerWeek && profile.workoutDurationMinutes
          ? `${profile.workoutDaysPerWeek} days · ${profile.workoutDurationMinutes} min`
          : undefined,
    },
    {
      label: "Experience",
      value: EXPERIENCE_OPTIONS.find(
        (o) => o.value === profile.trainingExperience,
      )?.label,
    },
    {
      label: "Nutrition",
      value: NUTRITION_OPTIONS.find((o) => o.value === profile.nutritionStyle)
        ?.label,
    },
  ];
}
