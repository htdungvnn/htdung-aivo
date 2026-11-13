import type { OnboardingProfile } from "@aivo/types";
import { formatHeight, formatWeight } from "@aivo/units";

import { DEFAULT_LOCALE, type Locale } from "@aivo/i18n";

import { reviewLabels, trainingSummary } from "./copy";
import { experienceOptions, goalOptions, nutritionOptions } from "./options";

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
 *
 * The locale decides the language of both the row labels and the option
 * labels, so the whole summary speaks one language.
 */
export function reviewRows(
  profile: OnboardingProfile,
  locale: Locale = DEFAULT_LOCALE,
): ReviewRow[] {
  const units = profile.units ?? "METRIC";
  const labels = reviewLabels(locale);

  return [
    {
      label: labels.goal,
      value: goalOptions(locale).find((o) => o.value === profile.primaryGoal)
        ?.label,
    },
    {
      label: labels.start,
      value:
        profile.heightCm && profile.weightKg
          ? `${formatHeight(profile.heightCm, units)} · ${formatWeight(profile.weightKg, units)}`
          : undefined,
    },
    {
      label: labels.training,
      value:
        profile.workoutDaysPerWeek && profile.workoutDurationMinutes
          ? trainingSummary(
              locale,
              profile.workoutDaysPerWeek,
              profile.workoutDurationMinutes,
            )
          : undefined,
    },
    {
      label: labels.experience,
      value: experienceOptions(locale).find(
        (o) => o.value === profile.trainingExperience,
      )?.label,
    },
    {
      label: labels.nutrition,
      value: nutritionOptions(locale).find(
        (o) => o.value === profile.nutritionStyle,
      )?.label,
    },
  ];
}
