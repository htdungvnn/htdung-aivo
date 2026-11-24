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
 *
 * Every sample carries the subject of the question, so the row reads at a
 * glance and the user finds the question he had in mind before he reads it.
 *
 * The list lives in this package so the Web app and the Mobile app offer
 * the same questions: a user who learned a question on one platform finds
 * it on the other.
 */

/** The subject of a sample message. */
export type CoachChatSampleSubject =
  | "plan"
  | "meal"
  | "protein"
  | "workout"
  | "weight"
  | "recovery";

/** One sample message of the coach. */
export type CoachChatSample = {
  /** The key of the question. */
  key: TranslationKey;
  /** The subject of the question. */
  subject: CoachChatSampleSubject;
  /**
   * True when the question is the one the coach suggests today.
   *
   * Only one question carries the tag, so the tag marks the suggestion
   * instead of becoming decoration on every row.
   */
  suggested?: boolean;
};

/**
 * The sample messages of the coach, in the order they are shown.
 */
export const COACH_CHAT_SAMPLES: readonly CoachChatSample[] = [
  {
    key: "coach.chat.sample.planDay",
    subject: "plan",
    suggested: true,
  },
  { key: "coach.chat.sample.mealBudget", subject: "meal" },
  { key: "coach.chat.sample.mealProtein", subject: "protein" },
  { key: "coach.chat.sample.workoutBeginner", subject: "workout" },
  { key: "coach.chat.sample.weightGoal", subject: "weight" },
  { key: "coach.chat.sample.recovery", subject: "recovery" },
];
