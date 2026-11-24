/**
 * The confirmation of a skip, and the undo of it.
 *
 * A skip with the reason "I am tired" or "I am sore" changes the day: the
 * engine puts a recovery session in place of the workout. The user must see
 * that before it happens, and must be able to take it back right after.
 *
 * The helpers below are pure: they read the activity and the reason and say
 * what will happen and what can be taken back. They never call the API.
 */

import type { ScheduleItem } from "@aivo/types";

/**
 * The reasons a user can give for skipping an activity.
 */
export const SCHEDULE_SKIP_REASONS = [
  "BUSY",
  "TIRED",
  "SORE",
  "UNMOTIVATED",
  "OTHER",
] as const;

/**
 * One reason of a skip.
 */
export type ScheduleSkipReason = (typeof SCHEDULE_SKIP_REASONS)[number];

/**
 * The key of the label of a reason of a skip.
 */
export function skipReasonKey(reason: ScheduleSkipReason): string {
  return `schedule.skip.${reason}`;
}

/**
 * The reasons that replace the workout with a recovery session.
 *
 * A busy or an unmotivated user keeps the plan as it is: the activity is
 * simply not done. A tired or a sore user gets a lighter day, so the engine
 * rewrites the workout.
 */
export const SCHEDULE_RECOVERY_REASONS: readonly ScheduleSkipReason[] = [
  "TIRED",
  "SORE",
];

/**
 * True when the skip of an activity replaces the workout with a recovery
 * session.
 *
 * @param item The activity the user wants to skip.
 * @param reason The reason the user gave.
 */
export function skipReplacesWorkout(
  item: ScheduleItem,
  reason: ScheduleSkipReason | undefined,
): boolean {
  return (
    item.type === "WORKOUT" &&
    reason !== undefined &&
    SCHEDULE_RECOVERY_REASONS.includes(reason)
  );
}

/**
 * What a skip will do to the day.
 *
 * The screen shows the warning before the skip happens, so the user never
 * loses a workout without being told.
 */
export type SkipPreview = {
  /** The reason the user gave. */
  reason: ScheduleSkipReason | undefined;
  /**
   * True when the workout is replaced by a recovery session.
   *
   * The screen warns the user before the skip, because the day changes.
   */
  replacesWorkout: boolean;
  /** True when the skip can be taken back. */
  canUndo: boolean;
};

/**
 * The preview of a skip.
 *
 * @param item The activity the user wants to skip.
 * @param reason The reason the user gave.
 */
export function previewSkip(
  item: ScheduleItem,
  reason: ScheduleSkipReason | undefined,
): SkipPreview {
  return {
    reason,
    replacesWorkout: skipReplacesWorkout(item, reason),
    canUndo: true,
  };
}

/**
 * The snapshot of an activity, taken before it is skipped.
 *
 * The undo puts the activity back exactly as it was, so the day never
 * carries a half-changed activity.
 */
export type ScheduleItemSnapshot = {
  /** The identifier of the activity. */
  id: string;
  /** The status the activity had before the skip. */
  status: ScheduleItem["status"];
  /** The metadata the activity had before the skip. */
  metadata: Record<string, unknown> | null;
};

/**
 * Take the snapshot of an activity.
 *
 * @param item The activity, before it is changed.
 */
export function snapshotOf(item: ScheduleItem): ScheduleItemSnapshot {
  return {
    id: item.id,
    status: item.status,
    metadata: item.metadata,
  };
}

/**
 * The number of milliseconds the undo of a skip stays available.
 *
 * Ten seconds is long enough to read the notice and to change the mind, and
 * short enough that the notice never stays on the screen.
 */
export const SCHEDULE_UNDO_WINDOW_MS = 10_000;
