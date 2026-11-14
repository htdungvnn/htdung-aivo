import type { TranslationKey } from "@aivo/i18n";
import type { ScheduleItem, ScheduleItemStatus, ScheduleItemType } from "@aivo/types";

/**
 * The view model of the schedule.
 *
 * The server sends the kind of an activity, the status of the activity and
 * the code of the reason of its place, never a sentence. The view model
 * turns those into the translation keys the dictionary interpolates, so the
 * copy of the schedule exists in exactly one place.
 */

/**
 * The key of the title of an activity.
 *
 * A generated activity carries the key of its own title, so the client
 * localizes it. An activity the user typed carries no key and keeps the
 * title the user gave.
 */
export function itemTitleKey(item: ScheduleItem): TranslationKey | null {
  return item.titleKey ? (item.titleKey as TranslationKey) : null;
}

/**
 * The key of the label of the kind of an activity.
 */
export function itemTypeKey(type: ScheduleItemType): TranslationKey {
  return `schedule.item.type.${type}` as TranslationKey;
}

/**
 * The key of the label of the status of an activity.
 */
export function itemStatusKey(status: ScheduleItemStatus): TranslationKey {
  return `schedule.status.${status}` as TranslationKey;
}

/**
 * The key of the explanation of the place of an activity.
 */
export function itemReasonKey(item: ScheduleItem): TranslationKey | null {
  if (!item.reason) {
    return null;
  }

  return `schedule.reason.${item.reason}` as TranslationKey;
}

/**
 * The state of an activity in the list of a day.
 *
 * The state decides the treatment of the row: a completed activity recedes,
 * a missed one carries its own color and a planned one stays in the
 * foreground.
 */
export type ScheduleItemState = "done" | "active" | "missed" | "planned";

/**
 * The state of an activity.
 */
export function itemState(item: ScheduleItem): ScheduleItemState {
  if (item.status === "COMPLETED") {
    return "done";
  }

  if (item.status === "IN_PROGRESS" || item.status === "RESCHEDULED") {
    return "active";
  }

  if (item.status === "MISSED" || item.status === "SKIPPED") {
    return "missed";
  }

  return "planned";
}

/**
 * The actions an activity offers.
 *
 * A locked activity is never moved, so the reschedule action disappears. A
 * completed activity cannot be skipped, so that action disappears too.
 */
export function itemActions(item: ScheduleItem): {
  canComplete: boolean;
  canSkip: boolean;
  canMove: boolean;
} {
  const done = item.status === "COMPLETED" || item.status === "CANCELLED";

  return {
    canComplete: !done && item.status !== "IN_PROGRESS",
    canSkip: !done,
    canMove: !item.isLocked && item.status !== "COMPLETED",
  };
}
