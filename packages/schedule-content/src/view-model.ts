/**
 * The view model of the schedule.
 *
 * The server sends the kind of an activity, the status of the activity and
 * the code of the reason of its place, never a sentence. The view model
 * turns those into the translation keys the dictionary interpolates, so the
 * copy of the schedule exists in exactly one place.
 *
 * The module is shared: the Web app and the Mobile app render the same day
 * with the same words, so the two never drift apart.
 */

import type { TranslationKey } from "@aivo/i18n";
import type {
  ExerciseId,
  ScheduleItem,
  ScheduleItemStatus,
  ScheduleItemType,
} from "@aivo/types";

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
 * The explanation of the place of an activity.
 *
 * The wording of the model comes first when it exists: it explains the
 * reason in a sentence the user can read. Without a model, the explanation
 * falls back to the deterministic reason of the engine, so the user always
 * knows why an activity sits where it sits.
 */
export type ScheduleItemExplanation =
  | { kind: "wording"; text: string }
  | { kind: "reason"; key: TranslationKey };

export function itemExplanation(
  item: ScheduleItem,
): ScheduleItemExplanation | null {
  if (item.explanation) {
    return { kind: "wording", text: item.explanation };
  }

  const key = itemReasonKey(item);

  return key ? { kind: "reason", key } : null;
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

/** An exercise of a session, as the engine wrote it into the metadata. */
export type ScheduleSessionBlock = {
  exerciseId: ExerciseId;
  sets: number;
  reps: number | null;
  holdSeconds: number | null;
  minutes: number;
};

/** The session of a workout, as the engine wrote it into the metadata. */
export type ScheduleSessionView = {
  warmUpMinutes: number | null;
  exercises: ScheduleSessionBlock[];
};

/**
 * The exercises of a workout.
 *
 * The engine of the server writes them into the metadata of the activity; an
 * activity without them, or with a shape the client does not know, shows no
 * list instead of a broken one.
 */
export function itemSession(item: ScheduleItem): ScheduleSessionView | null {
  const session = item.metadata?.["session"] as
    | {
        warmUp?: { minutes?: unknown } | null;
        exercises?: unknown;
      }
    | undefined;

  if (item.type !== "WORKOUT" || !session || !Array.isArray(session.exercises)) {
    return null;
  }

  const exercises = (session.exercises as Record<string, unknown>[]).filter(
    (block): block is ScheduleSessionBlock & Record<string, unknown> =>
      typeof block["exerciseId"] === "string" &&
      typeof block["sets"] === "number" &&
      typeof block["minutes"] === "number",
  );

  if (exercises.length === 0) {
    return null;
  }

  return {
    warmUpMinutes:
      typeof session.warmUp?.minutes === "number" ? session.warmUp.minutes : null,
    exercises: exercises.map((block) => ({
      exerciseId: block.exerciseId,
      sets: block.sets,
      reps: typeof block["reps"] === "number" ? block.reps : null,
      holdSeconds:
        typeof block["holdSeconds"] === "number" ? block.holdSeconds : null,
      minutes: block.minutes,
    })),
  };
}

/** The calories an activity burns, as the engine estimated them. */
export function itemCaloriesBurned(item: ScheduleItem): number | null {
  const value = item.metadata?.["caloriesBurned"];

  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** The key of the name of an exercise. */
export function exerciseNameKey(exerciseId: ExerciseId): TranslationKey {
  return `coach.exercise.${exerciseId}.name` as TranslationKey;
}

/**
 * True when the skip of an activity changes the day: a workout skipped
 * because the user is tired or sore is replaced by a recovery session, so
 * the day is read again.
 */
export function skipChangesDay(
  item: ScheduleItem,
  reason: string | undefined,
): boolean {
  return item.type === "WORKOUT" && (reason === "TIRED" || reason === "SORE");
}

/** The dish the engine suggested for a meal, as stored in the metadata. */
export type ScheduleMealSuggestionView = {
  mealId: string;
  name: string;
  calories: number;
  protein: number;
  /** True when the dish was written by a model and is an estimate. */
  isEstimate: boolean;
};

/**
 * The dish suggested for a meal activity, when the engine suggested one.
 */
export function itemMealSuggestion(
  item: ScheduleItem,
): ScheduleMealSuggestionView | null {
  const suggestion = item.metadata?.["suggestion"] as
    | Record<string, unknown>
    | undefined;

  if (
    item.type !== "MEAL" ||
    !suggestion ||
    typeof suggestion["mealId"] !== "string" ||
    typeof suggestion["name"] !== "string" ||
    typeof suggestion["calories"] !== "number" ||
    typeof suggestion["protein"] !== "number"
  ) {
    return null;
  }

  return {
    mealId: suggestion["mealId"],
    name: suggestion["name"],
    calories: suggestion["calories"],
    protein: suggestion["protein"],
    isEstimate: suggestion["source"] === "AI_ESTIMATED",
  };
}
