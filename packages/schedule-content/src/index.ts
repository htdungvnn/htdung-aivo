/**
 * The AIVO schedule content.
 *
 * The schedule feature owns the day of the user: the activities of the day,
 * the reason why each of them sits where it sits, the actions the user owns
 * and the way a skip is confirmed and taken back.
 *
 * The helpers below turn the schedule of the server into the values the two
 * clients show, so the Web app and the Mobile app read the same day in the
 * same order and say the same thing about it.
 *
 * Nothing here calculates a metric: the plan of the day, the conflicts and
 * the recovery belong to the deterministic engine of `@aivo/analytics`.
 */

export {
  exerciseNameKey,
  itemActions,
  itemCaloriesBurned,
  itemExplanation,
  itemMealSuggestion,
  itemReasonKey,
  itemSession,
  itemState,
  itemStatusKey,
  itemTitleKey,
  itemTypeKey,
  type ScheduleItemExplanation,
  type ScheduleItemState,
  type ScheduleMealSuggestionView,
  type ScheduleSessionBlock,
  type ScheduleSessionView,
} from "./view-model";

export {
  previewSkip,
  SCHEDULE_RECOVERY_REASONS,
  SCHEDULE_SKIP_REASONS,
  SCHEDULE_UNDO_WINDOW_MS,
  skipReasonKey,
  skipReplacesWorkout,
  snapshotOf,
  type ScheduleItemSnapshot,
  type ScheduleSkipReason,
  type SkipPreview,
} from "./skip";

export {
  scheduleItemAnchor,
  scheduleItemHref,
  scheduleItemIdOfHref,
  scheduleItemIdOfQuery,
  scheduleItemNativeHref,
  SCHEDULE_ITEM_ANCHOR_PATTERN,
  SCHEDULE_ITEM_QUERY_KEY,
} from "./deep-link";
