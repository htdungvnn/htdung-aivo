import type { MealType, RecommendationReason } from "@aivo/types";

/**
 * The user facing copy of the nutrition feature.
 *
 * The copy lives in one shared package so that the Web app and the Mobile app
 * say the same thing, and so that the wording can be reviewed in one place.
 */

/** The label of a meal slot. */
export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  DINNER: "Dinner",
  SNACK: "Snack",
};

/** The label of a nutrition source. */
export const NUTRITION_SOURCE_LABELS = {
  VERIFIED_DATABASE: "Verified nutrition data",
  AIVO_CURATED: "AIVO nutrition data",
  USER_ENTERED: "Entered by you",
  AI_ESTIMATED: "AI estimate",
} as const;

/** The label of a confidence level. */
export const CONFIDENCE_LABELS = {
  HIGH: "High confidence",
  NEEDS_REVIEW: "Needs review",
  UNABLE_TO_ESTIMATE: "Unable to estimate",
} as const;

/** The reason a recommendation fits, in a short sentence. */
export const RECOMMENDATION_REASON_LABELS: Record<
  RecommendationReason,
  string
> = {
  HIGH_PROTEIN: "High protein",
  FITS_REMAINING_CALORIES: "Fits your remaining calories",
  WITHIN_BUDGET: "Within your budget",
  READY_QUICKLY: "Ready quickly",
  MATCHES_PREFERENCE: "Matches your preferences",
  MATCHES_DIET: "Matches your diet",
};

/** The message shown when no recommendation satisfies every constraint. */
export const NO_RECOMMENDATION_NOTICE =
  "I couldn't find a strong match for all of these filters. Try increasing the budget, allowing more preparation time, or changing the meal.";

/** The message shown when the weekly budget cannot cover the planned meals. */
export const PLAN_INFEASIBLE_NOTICE =
  "Some preferences conflict. The hardest constraint is your budget, which does not cover the meals you asked for.";

/** The message shown when a scan cannot identify the meal confidently. */
export const SCAN_FAILED_NOTICE =
  "We couldn't confidently identify this meal. Try another photo or add the foods manually.";

/** The message shown when a user has logged nothing yet. */
export const EMPTY_DIARY_NOTICE =
  "Nothing logged yet. Take a photo of your meal and AIVO will help estimate it.";
