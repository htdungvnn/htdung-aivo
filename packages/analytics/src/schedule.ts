/**
 * The deterministic planning engine of the schedule.
 *
 * The engine decides what the user does, when they do it and why. It is
 * pure: it takes the availability, the preferences, the plan of the user and
 * the recovery state, and it returns the activities of a day and of a week.
 *
 * Everything here is a rule, never a guess:
 *
 * 1. An activity is only placed inside a window the user declared free,
 *    unless it is a flexible reminder such as a hydration prompt.
 * 2. A locked activity never moves and never overlaps another activity.
 * 3. A workout is placed in the window that matches the preferred time of
 *    the user, and it is shortened when the recovery is low.
 * 4. A day without a free window that fits the activity carries no
 *    activity: an overloaded day is never planned.
 *
 * The model never produces a number of the schedule. It may rewrite the
 * wording of an explanation, and the deterministic wording stays in place
 * when the model is unavailable.
 */

import type {
  ScheduleConflict,
  ScheduleItemSource,
  ScheduleItemStatus,
  ScheduleItemType,
  SchedulePreferences,
  SchedulePriority,
  ScheduleReason,
  ProgramDay,
} from "@aivo/types";

import { addDays } from "./period";
import { sessionFromProgramDay } from "./program";
import {
  ACTIVITY_MET,
  caloriesBurned,
  selectSessionExercises,
  sessionCalories,
  sessionFocusOf,
  type MuscleFamily,
} from "./workout-plan";

/** The minutes of a day. */
const MINUTES_PER_DAY = 1_440;

/**
 * The recovery state the engine reads.
 *
 * The state comes from the data the product already owns: the sleep of the
 * user and the load of the last sessions. A missing measurement never
 * becomes a bad state: it becomes a neutral one.
 */
export type ScheduleRecoveryState = "GOOD" | "MODERATE" | "LOW";

/**
 * One activity the engine produced.
 *
 * The shape is the shape of the contract, without the identity of the user
 * and without the timestamps: the API adds them when it stores the activity.
 */
export type SchedulePlanItem = {
  id: string;
  date: string;
  type: ScheduleItemType;
  /** The key of the copy of the title. */
  titleKey: string;
  /** The title in English, used when the dictionary has no key. */
  title: string;
  description: string | null;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  priority: SchedulePriority;
  status: ScheduleItemStatus;
  source: ScheduleItemSource;
  relatedEntityId: string | null;
  isLocked: boolean;
  reason: ScheduleReason | null;
  metadata: Record<string, unknown> | null;
};

/**
 * The inputs of the engine for one day.
 */
export type ScheduleDayInput = {
  /** The identifier of the user. */
  userId: string;
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  /** The day of the week, from 0 (Monday) to 6 (Sunday). */
  weekday: number;
  /** The preferences of the user. */
  preferences: SchedulePreferences;
  /**
   * The days of the week the user trains on.
   *
   * The engine never decides which days they are: the distribution of the
   * week is computed once and handed to every day.
   */
  trainingDays: number[];
  /** The recovery state of the day. */
  recovery: ScheduleRecoveryState;
  /**
   * The activities that are already placed on the day.
   *
   * A locked activity and an activity the user created are handed to the
   * engine, so the engine never places an activity on top of them.
   */
  existingItems: SchedulePlanItem[];
  /**
   * The latest weight of the user, in kilograms.
   *
   * It estimates the calories of the activities. A missing weight leaves the
   * calories unknown instead of guessed.
   */
  weightKg?: number | null;
  /**
   * The muscle groups the session of the day avoids, for example after the
   * user reported soreness.
   */
  avoidFamilies?: MuscleFamily[];
  /**
   * The day of the program the workout of the day comes from.
   *
   * When the product knows the program of the user, the session is the day
   * of the template, adapted to the equipment and to the recovery. Without
   * it the engine falls back to the rotating focus of the training days.
   */
  programDay?: ProgramDay | null;
};

/**
 * The inputs of the distribution of the week.
 */
export type ScheduleWeekInput = {
  /** The first day of the week, as `YYYY-MM-DD`. */
  from: string;
  /** The preferences of the user. */
  preferences: SchedulePreferences;
  /** The number of sessions the plan of the user schedules in a week. */
  workoutsPerWeek: number;
};

/**
 * The result of the distribution of the week.
 */
export type ScheduleWeekDistribution = {
  /** The days of the week the user trains on, from 0 (Monday) to 6. */
  trainingDays: number[];
  /** The days of the week the user rests on. */
  restDays: number[];
};

/**
 * The length of a meal, in minutes.
 */
export const SCHEDULE_MEAL_MINUTES = 30;

/**
 * The length of a hydration prompt, in minutes.
 */
export const SCHEDULE_HYDRATION_MINUTES = 5;

/**
 * The length of the wind down before the sleep target, in minutes.
 */
export const SCHEDULE_WIND_DOWN_MINUTES = 30;

/**
 * The length of a recovery session, in minutes.
 */
export const SCHEDULE_RECOVERY_MINUTES = 15;

/**
 * The length of a walk, in minutes.
 */
export const SCHEDULE_WALK_MINUTES = 20;

/**
 * The number of hydration prompts of a day.
 */
export const SCHEDULE_HYDRATION_COUNT = 3;

/**
 * The share of the session that survives a low recovery.
 *
 * A low recovery shortens the session instead of removing it: the user keeps
 * the habit, and the day stays light.
 */
export const SCHEDULE_LOW_RECOVERY_SHARE = 0.5;

/**
 * The shortest session the engine plans.
 */
export const SCHEDULE_MINIMUM_SESSION_MINUTES = 15;

/**
 * Parse a time of the day into the minutes since midnight.
 *
 * @returns The minutes, or `null` when the time is malformed.
 */
export function parseScheduleTime(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);

  if (!match) {
    return null;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours > 23 || minutes > 59) {
    return null;
  }

  return hours * 60 + minutes;
}

/**
 * Format the minutes since midnight into a time of the day.
 */
export function formatScheduleTime(minutes: number): string {
  const normalized = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(normalized / 60);
  const rest = normalized % 60;

  return `${String(hours).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

/**
 * The identifier of an activity of the engine.
 *
 * The identifier is derived from the user, the day and the kind of the
 * activity, so the generation of a day is idempotent: the same day always
 * produces the same identifiers.
 */
export function scheduleItemId(
  userId: string,
  date: string,
  key: string,
): string {
  return `sch_${userId}_${date}_${key}`;
}

/**
 * The days of the week the user trains on.
 *
 * The days are spread evenly over the days the user declared free, so a
 * user with four sessions a week does not train four days in a row and then
 * rest for three.
 *
 * The spread walks the whole week and skips the day of rest and the days the
 * user is never free. The result is stable: the same preferences always
 * produce the same training days.
 */
export function distributeTrainingDays(
  input: ScheduleWeekInput,
): ScheduleWeekDistribution {
  const requested = Math.max(0, Math.min(7, Math.round(input.workoutsPerWeek)));

  if (requested === 0) {
    return { trainingDays: [], restDays: [0, 1, 2, 3, 4, 5, 6] };
  }

  const isEligible = (day: number): boolean => {
    if (day === input.preferences.preferredRestDay) {
      return false;
    }

    return (input.preferences.availability[day] ?? []).length > 0;
  };

  const trainingDays: number[] = [];

  // The spread walks the week itself, not only the free days: a user with
  // four sessions a week trains on days that are spread over the week, so
  // the days in between are rest days.
  for (let index = 0; index < requested; index += 1) {
    const position = Math.round((index * 7) / requested);

    for (let offset = 0; offset < 7; offset += 1) {
      const day = (position + offset) % 7;

      if (trainingDays.includes(day)) {
        continue;
      }

      if (!isEligible(day)) {
        continue;
      }

      trainingDays.push(day);
      break;
    }
  }

  trainingDays.sort((left, right) => left - right);

  return {
    trainingDays,
    restDays: [0, 1, 2, 3, 4, 5, 6].filter((day) => !trainingDays.includes(day)),
  };
}

/**
 * The window of the day that matches the preferred time of the user.
 *
 * The windows are scored by the distance between their start and the ideal
 * start of the preferred time, so the closest window wins. The score is
 * deterministic: two windows with the same distance keep the order of the
 * user.
 */
export function preferredWindow(
  windows: { start: string; end: string }[],
  preferredWorkoutTime: SchedulePreferences["preferredWorkoutTime"],
): { start: string; end: string } | null {
  if (windows.length === 0) {
    return null;
  }

  const target = idealStartOf(preferredWorkoutTime);

  let best: { start: string; end: string } | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const window of windows) {
    const start = parseScheduleTime(window.start);

    if (start === null) {
      continue;
    }

    const distance = Math.abs(start - target);

    if (distance < bestDistance) {
      bestDistance = distance;
      best = window;
    }
  }

  return best;
}

/**
 * The ideal start of a preferred time.
 */
function idealStartOf(
  preferredWorkoutTime: SchedulePreferences["preferredWorkoutTime"],
): number {
  switch (preferredWorkoutTime) {
    case "MORNING":
      return 7 * 60;
    case "AFTERNOON":
      return 14 * 60;
    case "EVENING":
      return 18 * 60;
    default:
      return 12 * 60;
  }
}

/**
 * Find a free slot of a length inside the windows of a day.
 *
 * The search walks the windows of the day in the order of the user and
 * returns the first slot that fits and does not overlap a busy moment. The
 * result is deterministic: the same windows and the same busy moments always
 * produce the same slot.
 *
 * @param windows The windows the user declared free.
 * @param duration The length of the activity, in minutes.
 * @param busy The moments that are already taken.
 */
export function findAvailableSlot(
  windows: { start: string; end: string }[],
  duration: number,
  busy: { start: string; end: string }[] = [],
): { start: string; end: string } | null {
  if (duration <= 0) {
    return null;
  }

  const busySlots = busy
    .flatMap((slot) => expandSlot(slot))
    .sort((left, right) => left.start - right.start);

  for (const window of windows) {
    const windowStart = parseScheduleTime(window.start);
    const windowEnd = parseScheduleTime(window.end);

    if (windowStart === null || windowEnd === null) {
      continue;
    }

    let cursor = windowStart;

    while (cursor + duration <= windowEnd) {
      const end = cursor + duration;

      const overlaps = busySlots.some(
        (slot) => cursor < slot.end && end > slot.start,
      );

      if (!overlaps) {
        return { start: formatScheduleTime(cursor), end: formatScheduleTime(end) };
      }

      // The cursor moves to the end of the first busy slot it touches, so the
      // search never walks minute by minute.
      const blocker = busySlots.find(
        (slot) => cursor < slot.end && end > slot.start,
      );

      if (!blocker) {
        break;
      }

      cursor = blocker.end;
    }
  }

  return null;
}

/**
 * Expand a moment into the minutes it covers.
 *
 * A moment whose end is earlier than its start crosses the midnight, like a
 * sleep target: it is expanded into two moments, so the search of a free slot
 * never places an activity on top of it.
 */
function expandSlot(slot: {
  start: string;
  end: string;
}): { start: number; end: number }[] {
  const start = parseScheduleTime(slot.start);
  const end = parseScheduleTime(slot.end);

  if (start === null || end === null) {
    return [];
  }

  if (end > start) {
    return [{ start, end }];
  }

  if (end === start) {
    return [{ start, end: start + 1 }];
  }

  return [
    { start, end: MINUTES_PER_DAY },
    { start: 0, end },
  ];
}

/**
 * Detect the overlaps between the activities of a day.
 *
 * Two activities overlap when they share a moment. The conflicts are sorted
 * by the start of the overlap, so the list is stable.
 */
export function detectConflicts(
  items: SchedulePlanItem[],
): ScheduleConflict[] {
  const sorted = [...items].sort((left, right) =>
    left.startTime.localeCompare(right.startTime),
  );

  const conflicts: ScheduleConflict[] = [];

  for (let index = 0; index < sorted.length; index += 1) {
    for (let other = index + 1; other < sorted.length; other += 1) {
      const first = sorted[index]!;
      const second = sorted[other]!;

      const firstSlots = expandSlot({
        start: first.startTime,
        end: first.endTime,
      });
      const secondSlots = expandSlot({
        start: second.startTime,
        end: second.endTime,
      });

      for (const firstSlot of firstSlots) {
        for (const secondSlot of secondSlots) {
          const start = Math.max(firstSlot.start, secondSlot.start);
          const end = Math.min(firstSlot.end, secondSlot.end);

          if (start < end) {
            conflicts.push({
              firstItemId: first.id,
              secondItemId: second.id,
              startTime: formatScheduleTime(start),
              endTime: formatScheduleTime(end),
            });
          }
        }
      }
    }
  }

  return conflicts;
}

/**
 * One activity the resolution moves.
 *
 * A move is a new start and a new end for an activity. The resolution never
 * changes the length of an activity and never changes its kind: it only
 * moves it to a moment that is free.
 */
export type ScheduleConflictMove = {
  /** The identifier of the activity that moves. */
  itemId: string;
  /** The new start of the activity, as `HH:mm`. */
  startTime: string;
  /** The new end of the activity, as `HH:mm`. */
  endTime: string;
};

/**
 * The inputs of the resolution of the conflicts of a day.
 */
export type ScheduleConflictResolutionInput = {
  /** The activities of the day. */
  items: SchedulePlanItem[];
  /**
   * The windows the user declared free, as `HH:mm`.
   *
   * The windows are the same ones the engine placed the activities in, so a
   * move never lands outside of the availability of the user.
   */
  windows: { start: string; end: string }[];
};

/**
 * The result of the resolution of the conflicts of a day.
 */
export type ScheduleConflictResolution = {
  /** The activities that move. */
  moves: ScheduleConflictMove[];
  /**
   * The conflicts that stay.
   *
   * A conflict stays when it cannot be cleared: the activity is locked, or
   * no window of the user is long enough and free. The client shows what it
   * could not fix, so the user is never told everything is fine when it is
   * not.
   */
  remainingConflicts: ScheduleConflict[];
};

/**
 * Resolve the conflicts of a day.
 *
 * The resolution is deterministic: no model is asked and no clock is read.
 *
 * The rules are:
 *
 * 1. A locked activity never moves. It is the promise of the user, so the
 *    engine never breaks it.
 * 2. An activity that is done, missed, skipped or cancelled never moves.
 *    The past of the day is not rewritten.
 * 3. The activity that moves is the one that can move: a flexible reminder
 *    moves before a workout, so the day keeps its shape.
 * 4. The activity moves to the first free window that fits it, so the
 *    resolution is stable and never wanders.
 *
 * @returns The moves and the conflicts that stay.
 */
export function resolveConflicts(
  input: ScheduleConflictResolutionInput,
): ScheduleConflictResolution {
  const moves: ScheduleConflictMove[] = [];

  // The activities that moved already, so the next move sees them.
  const placed = input.items.map((item) => ({ ...item }));

  /**
   * Whether an activity can move.
   */
  const canMove = (item: SchedulePlanItem): boolean => {
    if (item.isLocked) {
      return false;
    }

    return item.status === "PLANNED" || item.status === "IN_PROGRESS";
  };

  /**
   * The importance of an activity when two of them have to give way.
   *
   * A flexible reminder moves first, then a meal, then the recovery, then
   * the workout. The workout is the last one to move, because it is the
   * activity the user planned their day around.
   */
  const flexibilityOf = (item: SchedulePlanItem): number => {
    switch (item.type) {
      case "HYDRATION":
      case "WALK":
      case "HABIT":
        return 0;
      case "MEAL":
        return 1;
      case "RECOVERY":
        return 2;
      case "WORKOUT":
        return 3;
      default:
        return 1;
    }
  };

  /*
   * The conflicts are resolved one at a time, and the list is read again
   * after every move: a move can free a conflict or create one, so the
   * engine always works on the day as it stands.
   */
  for (let round = 0; round < input.items.length; round += 1) {
    const conflicts = detectConflicts(placed);

    if (conflicts.length === 0) {
      break;
    }

    const conflict = conflicts[0]!;

    const first = placed.find((item) => item.id === conflict.firstItemId);
    const second = placed.find((item) => item.id === conflict.secondItemId);

    if (!first || !second) {
      break;
    }

    // The activity that gives way is the most flexible one of the pair.
    const candidates = [first, second].filter(canMove);

    if (candidates.length === 0) {
      /*
       * The conflict cannot be cleared by moving one of the two activities,
       * so it stays. The engine stops here instead of moving an activity
       * that has nothing to do with the conflict.
       */
      break;
    }

    const mover = candidates.sort(
      (left, right) =>
        flexibilityOf(left) - flexibilityOf(right) ||
        left.startTime.localeCompare(right.startTime),
    )[0]!;

    /*
     * The busy moments are the ones of the day, without the activity that
     * moves: the activity may move into the moment it held.
     */
    const busy = placed
      .filter((item) => item.id !== mover.id)
      .map((item) => ({ start: item.startTime, end: item.endTime }));

    const slot = findAvailableSlot(input.windows, mover.durationMinutes, busy);

    if (!slot) {
      break;
    }

    mover.startTime = slot.start;
    mover.endTime = slot.end;

    moves.push({
      itemId: mover.id,
      startTime: slot.start,
      endTime: slot.end,
    });
  }

  const remainingConflicts = detectConflicts(placed);

  return { moves, remainingConflicts };
}

/**
 * Build the activities of a day.
 *
 * The order of the builders is the order of the importance of the
 * activities: the flexible reminders first, then the meals, then the
 * workout, then the recovery, and the sleep target last.
 */
export function buildDayPlan(input: ScheduleDayInput): SchedulePlanItem[] {
  const items: SchedulePlanItem[] = [...input.existingItems];

  const busy = items.map((item) => ({
    start: item.startTime,
    end: item.endTime,
  }));

  const windows = input.preferences.availability[input.weekday] ?? [];

  // The rigid activities are placed first: the meals and the workout sit
  // where the user asked for them, and the flexible reminders fit around
  // them.
  const rigid = [
    ...buildMealItems(input, busy),
    ...buildActivityItems(input, windows, busy),
    ...buildSleepItems(input, busy),
  ];

  items.push(...rigid, ...buildHydrationItems(input, busy));

  return items.sort((left, right) => {
    const byTime = left.startTime.localeCompare(right.startTime);

    if (byTime !== 0) {
      return byTime;
    }

    return left.id.localeCompare(right.id);
  });
}

/**
 * The hydration prompts of a day.
 *
 * A hydration prompt is a flexible reminder: it takes a few seconds, so it
 * is placed between the wake up time and the sleep time even when the user
 * is not free. The prompt avoids the moments that are already taken, so it
 * never lands on top of a meal or of a workout.
 */
function buildHydrationItems(
  input: ScheduleDayInput,
  busy: { start: string; end: string }[],
): SchedulePlanItem[] {
  const wakeUp = parseScheduleTime(input.preferences.wakeUpTime);
  const sleep = parseScheduleTime(input.preferences.sleepTime);

  if (wakeUp === null || sleep === null || sleep <= wakeUp) {
    return [];
  }

  const span = sleep - wakeUp;
  const step = Math.floor(span / (SCHEDULE_HYDRATION_COUNT + 1));

  const items: SchedulePlanItem[] = [];

  for (let index = 1; index <= SCHEDULE_HYDRATION_COUNT; index += 1) {
    const start = wakeUp + step * index;

    if (start + SCHEDULE_HYDRATION_MINUTES > sleep) {
      continue;
    }

    const startTime = formatScheduleTime(start);
    const endTime = formatScheduleTime(start + SCHEDULE_HYDRATION_MINUTES);

    const overlaps = busy.some(
      (slot) => startTime < slot.end && endTime > slot.start,
    );

    if (overlaps) {
      continue;
    }

    items.push({
      id: scheduleItemId(input.userId, input.date, `HYDRATION_${index}`),
      date: input.date,
      type: "HYDRATION",
      titleKey: "schedule.item.hydration",
      title: "Hydration",
      description: null,
      startTime,
      endTime,
      durationMinutes: SCHEDULE_HYDRATION_MINUTES,
      priority: "LOW",
      status: "PLANNED",
      source: "AI",
      relatedEntityId: null,
      isLocked: false,
      reason: "GOAL_TARGET",
      metadata: null,
    });
  }

  busy.push(
    ...items.map((item) => ({ start: item.startTime, end: item.endTime })),
  );

  return items;
}

/**
 * The meals of a day.
 *
 * A meal follows the times of the user: the meals are never moved, because
 * eating at another hour than the body expects is a change the user never
 * asked for.
 */
function buildMealItems(
  input: ScheduleDayInput,
  busy: { start: string; end: string }[],
): SchedulePlanItem[] {
  const meals = [
    { key: "BREAKFAST", label: "Breakfast", time: input.preferences.mealTimes.breakfast },
    { key: "LUNCH", label: "Lunch", time: input.preferences.mealTimes.lunch },
    { key: "DINNER", label: "Dinner", time: input.preferences.mealTimes.dinner },
  ];

  const items: SchedulePlanItem[] = [];

  for (const meal of meals) {
    const start = parseScheduleTime(meal.time);

    if (start === null) {
      continue;
    }

    const startTime = formatScheduleTime(start);
    const endTime = formatScheduleTime(start + SCHEDULE_MEAL_MINUTES);

    items.push({
      id: scheduleItemId(input.userId, input.date, `MEAL_${meal.key}`),
      date: input.date,
      type: "MEAL",
      titleKey: `schedule.item.meal.${meal.key.toLowerCase()}`,
      title: meal.label,
      description: null,
      startTime,
      endTime,
      durationMinutes: SCHEDULE_MEAL_MINUTES,
      priority: "NORMAL",
      status: "PLANNED",
      source: "AI",
      relatedEntityId: null,
      isLocked: false,
      reason: "PLAN_TARGET",
      metadata: null,
    });
  }

  busy.push(
    ...items.map((item) => ({ start: item.startTime, end: item.endTime })),
  );

  return items;
}

/**
 * The training, the recovery and the movement activities of a day.
 */
function buildActivityItems(
  input: ScheduleDayInput,
  windows: { start: string; end: string }[],
  busy: { start: string; end: string }[],
): SchedulePlanItem[] {
  const isTrainingDay = input.trainingDays.includes(input.weekday);
  const items: SchedulePlanItem[] = [];

  if (isTrainingDay) {
    const workout = buildWorkoutItem(input, windows, busy);

    if (workout) {
      items.push(workout);
    }
  } else {
    const recovery = buildRecoveryItem(input, windows, busy);

    if (recovery) {
      items.push(recovery);
    }

    const walk = buildWalkItem(input, windows, busy);

    if (walk) {
      items.push(walk);
    }
  }

  return items;
}

/**
 * The workout of a training day.
 *
 * A low recovery shortens the session and moves the reason of the activity:
 * the user is told why the day is lighter instead of being told nothing.
 */
function buildWorkoutItem(
  input: ScheduleDayInput,
  windows: { start: string; end: string }[],
  busy: { start: string; end: string }[],
): SchedulePlanItem | null {
  const planned = input.preferences.workoutDurationMinutes;
  const duration =
    input.recovery === "LOW"
      ? Math.max(
          SCHEDULE_MINIMUM_SESSION_MINUTES,
          Math.floor(planned * SCHEDULE_LOW_RECOVERY_SHARE),
        )
      : planned;

  const window = preferredWindow(
    windows,
    input.preferences.preferredWorkoutTime,
  );

  const candidates = window ? [window, ...windows.filter((entry) => entry !== window)] : windows;

  for (const candidate of candidates) {
    const slot = findAvailableSlot([candidate], duration, busy);

    if (!slot) {
      continue;
    }

    const reason: ScheduleReason =
      input.recovery === "LOW"
        ? "RECOVERY_ADJUSTED"
        : input.preferences.preferredWorkoutTime === "NO_PREFERENCE"
          ? "AVAILABILITY"
          : "PREFERRED_WINDOW";

    // The focus rotates over the training days of the week, so the muscles
    // of one session rest during the next one.
    const trainingIndex = [...input.trainingDays]
      .sort((left, right) => left - right)
      .indexOf(input.weekday);

    // The day of the program wins when the product knows it: the template
    // is the plan the user agreed on, and the rotating focus is only the
    // fallback for a user without a program.
    const programSession = input.programDay
      ? sessionFromProgramDay({
          day: input.programDay,
          durationMinutes: duration,
          recovery: input.recovery,
        })
      : null;

    const session =
      programSession ??
      selectSessionExercises({
        focus: sessionFocusOf(Math.max(0, trainingIndex)),
        recovery: input.recovery,
        durationMinutes: duration,
        avoidFamilies: input.avoidFamilies ?? [],
      });

    return {
      id: scheduleItemId(input.userId, input.date, "WORKOUT"),
      date: input.date,
      type: "WORKOUT",
      titleKey: "schedule.item.workout",
      title: "Training session",
      description: null,
      startTime: slot.start,
      endTime: slot.end,
      durationMinutes: duration,
      priority: "HIGH",
      status: "PLANNED",
      source: "AI",
      relatedEntityId: null,
      isLocked: false,
      reason,
      metadata: {
        recovery: input.recovery,
        plannedDurationMinutes: planned,
        session,
        caloriesBurned: sessionCalories(session, input.weightKg ?? null),
      },
    };
  }

  return null;
}

/**
 * The metadata of a light activity: its calories, from its MET.
 */
function lightActivityMetadata(
  met: number,
  minutes: number,
  weightKg: number | null | undefined,
): Record<string, unknown> {
  return { caloriesBurned: caloriesBurned(met, weightKg ?? null, minutes) };
}

/**
 * The recovery session that replaces a workout the user skipped because they
 * were tired or sore: stretching, at the moment of the workout.
 */
export function replacementRecoveryItem(
  workout: SchedulePlanItem,
  weightKg: number | null,
): SchedulePlanItem {
  const start = parseScheduleTime(workout.startTime) ?? 0;

  return {
    ...workout,
    id: `${workout.id}_RECOVERY`,
    type: "RECOVERY",
    titleKey: "schedule.item.recovery",
    title: "Recovery session",
    endTime: formatScheduleTime(start + SCHEDULE_RECOVERY_MINUTES),
    durationMinutes: SCHEDULE_RECOVERY_MINUTES,
    priority: "NORMAL",
    status: "PLANNED",
    isLocked: false,
    reason: "RECOVERY_ADJUSTED",
    metadata: {
      ...lightActivityMetadata(
        ACTIVITY_MET.STRETCHING,
        SCHEDULE_RECOVERY_MINUTES,
        weightKg,
      ),
      replaces: workout.id,
    },
  };
}

/**
 * The recovery session of a day the user does not train on.
 */
function buildRecoveryItem(
  input: ScheduleDayInput,
  windows: { start: string; end: string }[],
  busy: { start: string; end: string }[],
): SchedulePlanItem | null {
  const slot = findAvailableSlot(windows, SCHEDULE_RECOVERY_MINUTES, busy);

  if (!slot) {
    return null;
  }

  return {
    id: scheduleItemId(input.userId, input.date, "RECOVERY"),
    date: input.date,
    type: "RECOVERY",
    titleKey: "schedule.item.recovery",
    title: "Recovery session",
    description: null,
    startTime: slot.start,
    endTime: slot.end,
    durationMinutes: SCHEDULE_RECOVERY_MINUTES,
    priority: "NORMAL",
    status: "PLANNED",
    source: "AI",
    relatedEntityId: null,
    isLocked: false,
    reason: "RECOVERY_DAY",
    metadata: lightActivityMetadata(
      ACTIVITY_MET.STRETCHING,
      SCHEDULE_RECOVERY_MINUTES,
      input.weightKg,
    ),
  };
}

/**
 * The movement activity of a day the user does not train on.
 *
 * The activity is a suggestion: it is only placed when the user has a free
 * window, and it never takes the place of the recovery session.
 */
function buildWalkItem(
  input: ScheduleDayInput,
  windows: { start: string; end: string }[],
  busy: { start: string; end: string }[],
): SchedulePlanItem | null {
  const slot = findAvailableSlot(windows, SCHEDULE_WALK_MINUTES, busy);

  if (!slot) {
    return null;
  }

  return {
    id: scheduleItemId(input.userId, input.date, "WALK"),
    date: input.date,
    type: "WALK",
    titleKey: "schedule.item.walk",
    title: "Walk",
    description: null,
    startTime: slot.start,
    endTime: slot.end,
    durationMinutes: SCHEDULE_WALK_MINUTES,
    priority: "LOW",
    status: "PLANNED",
    source: "AI",
    relatedEntityId: null,
    isLocked: false,
    reason: "MOVEMENT",
    metadata: lightActivityMetadata(
      ACTIVITY_MET.WALK,
      SCHEDULE_WALK_MINUTES,
      input.weightKg,
    ),
  };
}

/**
 * The wind down and the sleep target of a day.
 */
function buildSleepItems(
  input: ScheduleDayInput,
  busy: { start: string; end: string }[],
): SchedulePlanItem[] {
  const sleep = parseScheduleTime(input.preferences.sleepTime);
  const wakeUp = parseScheduleTime(input.preferences.wakeUpTime);

  if (sleep === null) {
    return [];
  }

  const items: SchedulePlanItem[] = [];

  const windDownStart = sleep - SCHEDULE_WIND_DOWN_MINUTES;

  if (windDownStart >= 0) {
    items.push({
      id: scheduleItemId(input.userId, input.date, "WIND_DOWN"),
      date: input.date,
      type: "RECOVERY",
      titleKey: "schedule.item.windDown",
      title: "Wind down",
      description: null,
      startTime: formatScheduleTime(windDownStart),
      endTime: formatScheduleTime(sleep),
      durationMinutes: SCHEDULE_WIND_DOWN_MINUTES,
      priority: "NORMAL",
      status: "PLANNED",
      source: "AI",
      relatedEntityId: null,
      isLocked: false,
      reason: "RECOVERY_DAY",
      metadata: null,
    });
  }

  const duration =
    wakeUp === null
      ? 8 * 60
      : (MINUTES_PER_DAY - sleep + wakeUp) % MINUTES_PER_DAY || 8 * 60;

  items.push({
    id: scheduleItemId(input.userId, input.date, "SLEEP"),
    date: input.date,
    type: "SLEEP",
    titleKey: "schedule.item.sleep",
    title: "Sleep target",
    description: null,
    startTime: formatScheduleTime(sleep),
    // The sleep target ends the next morning, so the end is earlier than the
    // start on the clock of the day. The duration carries the real length.
    endTime: formatScheduleTime(sleep + duration),
    durationMinutes: duration,
    priority: "HIGH",
    status: "PLANNED",
    source: "AI",
    relatedEntityId: null,
    isLocked: false,
    reason: "GOAL_TARGET",
    metadata: null,
  });
  busy.push(
    ...items.map((item) => ({ start: item.startTime, end: item.endTime })),
  );

  return items;
}

/**
 * The status of an activity whose moment passed.
 *
 * An activity that was planned and whose moment passed is missed, unless
 * the user already decided what happened to it. A locked activity is never
 * settled: the user owns it.
 */
export function settleMissedItems(
  items: SchedulePlanItem[],
  now: string,
): { items: SchedulePlanItem[]; missed: number } {
  const current = parseScheduleTime(now);
  let missed = 0;

  const settled = items.map((item) => {
    if (current === null) {
      return item;
    }

    const end = parseScheduleTime(item.endTime);
    const start = parseScheduleTime(item.startTime);

    if (end === null || start === null || end > current) {
      return item;
    }

    // An activity that crosses the midnight is never missed: a sleep target
    // that started at 23:00 is still running at half past midnight.
    if (end <= start) {
      return item;
    }

    if (item.status !== "PLANNED" || item.isLocked) {
      return item;
    }

    missed += 1;

    return { ...item, status: "MISSED" as ScheduleItemStatus };
  });

  return { items: settled, missed };
}

/**
 * The summary of a day of the schedule.
 */
export function summarizeScheduleDay(items: SchedulePlanItem[]): {
  totalItems: number;
  completedItems: number;
  missedItems: number;
  remainingItems: number;
  workoutMinutes: number;
  caloriesBurned: number | null;
} {
  const completedItems = items.filter(
    (item) => item.status === "COMPLETED",
  ).length;

  const missedItems = items.filter((item) => item.status === "MISSED").length;

  // What is left to do: an activity that is planned or under way. A skipped,
  // a missed or a cancelled activity is over, so it is never "left".
  const remainingItems = items.filter(
    (item) => item.status === "PLANNED" || item.status === "IN_PROGRESS",
  ).length;

  const workoutMinutes = items
    .filter((item) => item.type === "WORKOUT")
    .reduce((sum, item) => sum + item.durationMinutes, 0);

  return {
    totalItems: items.length,
    completedItems,
    missedItems,
    remainingItems,
    workoutMinutes,
    caloriesBurned: caloriesOfDay(items),
  };
}

/**
 * The calories the activities of a day burn, in kcal.
 *
 * Only the activities that are done or still to do count: a skipped, a
 * missed or a cancelled activity burned nothing. The value is unknown when
 * no activity of the day knows its calories, for example without a weight.
 */
function caloriesOfDay(items: SchedulePlanItem[]): number | null {
  const known = items.filter(
    (item) => typeof item.metadata?.["caloriesBurned"] === "number",
  );

  if (known.length === 0) {
    return null;
  }

  return known
    .filter(
      (item) =>
        item.status === "PLANNED" ||
        item.status === "IN_PROGRESS" ||
        item.status === "COMPLETED",
    )
    .reduce((sum, item) => sum + (item.metadata?.["caloriesBurned"] as number), 0);
}

/**
 * The summary of a week of the schedule.
 *
 * The clients show how many workouts and recovery sessions the week holds,
 * and how much of it is done. The numbers are counted here, once, so the Web
 * and the Mobile app never count them on their own.
 */
export function summarizeScheduleWeek(days: SchedulePlanItem[][]): {
  workoutItems: number;
  recoveryItems: number;
  totalItems: number;
  completedItems: number;
  missedItems: number;
  remainingItems: number;
  workoutMinutes: number;
  caloriesBurned: number | null;
} {
  const items = days.flat();
  const day = summarizeScheduleDay(items);

  return {
    workoutItems: items.filter((item) => item.type === "WORKOUT").length,
    recoveryItems: items.filter((item) => item.type === "RECOVERY").length,
    totalItems: day.totalItems,
    completedItems: day.completedItems,
    missedItems: day.missedItems,
    remainingItems: day.remainingItems,
    workoutMinutes: day.workoutMinutes,
    caloriesBurned: day.caloriesBurned,
  };
}

/**
 * The weekdays of a range of days, from 0 (Monday) to 6 (Sunday).
 */
export function weekdayOf(date: string): number {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();

  return day === 0 ? 6 : day - 1;
}

/**
 * The days of a week, from the first day of the week.
 */
export function weekDays(from: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDays(from, index));
}
