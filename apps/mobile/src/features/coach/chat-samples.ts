import type { TranslationKey } from "@aivo/i18n";

/**
 * The sample messages of the coach.
 *
 * The samples are the questions a user asks most often, written out so the
 * user can send one with a single tap. They are data, so the screen renders
 * them and a test can read them without rendering anything.
 *
 * The list is short on purpose: a wall of questions reads like a menu the
 * user has to study. Six questions cover the day of a user: the plan, the
 * food, the protein, the training, the goal and the recovery.
 */
export const COACH_CHAT_SAMPLES: readonly TranslationKey[] = [
  "coach.chat.sample.planDay",
  "coach.chat.sample.mealBudget",
  "coach.chat.sample.mealProtein",
  "coach.chat.sample.workoutBeginner",
  "coach.chat.sample.weightGoal",
  "coach.chat.sample.recovery",
];
