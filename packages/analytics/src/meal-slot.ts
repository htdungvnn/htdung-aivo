/**
 * The meal slot of the day.
 *
 * The diary of a day has four slots: the breakfast, the lunch, the dinner and
 * the snack. The user who opens the nutrition screen at 11:30 in the morning
 * wants to log a lunch, and the user who opens it at 21:00 wants to log a
 * dinner. A button that always says "log a meal" makes the user read the
 * screen to work out what the app expects of them.
 *
 * The engine names the slot that is open right now, so both clients can write
 * a button that says "log a lunch" instead of "log a meal".
 *
 * The rule reads the meals of the day, so a slot the user already filled is
 * never proposed again: the engine moves to the next slot. The rule is
 * deterministic and reads no clock of its own: the caller passes the moment,
 * so the same moment always produces the same slot.
 */

import type { MealType } from "@aivo/types";

/**
 * The meal slots of a day, in the order the day runs.
 *
 * The snack is not a slot of the day: it is an addition, so it never
 * replaces a main meal.
 */
export const DAY_MEAL_SLOTS = [
  "BREAKFAST",
  "LUNCH",
  "DINNER",
] as const satisfies readonly MealType[];

/**
 * One slot of the day.
 */
export type DayMealSlot = (typeof DAY_MEAL_SLOTS)[number];

/**
 * The hour a slot opens.
 *
 * The slot opens two hours before the hour it is named after, so the user can
 * still log a breakfast at 9:00 and a lunch at 10:30.
 */
const SLOT_OPEN_HOUR: Record<(typeof DAY_MEAL_SLOTS)[number], number> = {
  BREAKFAST: 5,
  LUNCH: 10,
  DINNER: 16,
};

/**
 * The hour a slot closes.
 *
 * The slot closes when the next one opens, so two slots are never open at the
 * same time. The dinner closes at 23:00: after that the day is over and the
 * screen asks for a snack, not for a meal.
 */
const SLOT_CLOSE_HOUR: Record<(typeof DAY_MEAL_SLOTS)[number], number> = {
  BREAKFAST: 10,
  LUNCH: 16,
  DINNER: 23,
};

/**
 * The input of the meal slot of the day.
 */
export type MealSlotInput = {
  /** The slots the user already logged today. */
  loggedSlots?: MealType[];
  /**
   * The hour of the day, in the time zone of the user, from 0 to 23.
   *
   * The caller passes the hour, so the engine reads no clock of its own.
   */
  hour: number;
};

/**
 * The hour of the day, clamped to the hours a day can have.
 */
function clampHour(hour: number): number {
  if (!Number.isFinite(hour)) {
    return 0;
  }

  return Math.max(0, Math.min(23, Math.floor(hour)));
}

/**
 * The slot the hour of the day falls into.
 */
function slotOfHour(hour: number): DayMealSlot | null {
  return (
    DAY_MEAL_SLOTS.find(
      (slot) => hour >= SLOT_OPEN_HOUR[slot] && hour < SLOT_CLOSE_HOUR[slot],
    ) ?? null
  );
}

/**
 * The slot the user is expected to log right now.
 *
 * The function returns the slot of the hour of the day when the user did not
 * log it yet. When the user already logged that slot, the engine returns the
 * next slot of the day that is still to come, so the button of the screen
 * invites the user to prepare for the next meal instead of repeating the one
 * they just ate.
 *
 * The function returns `null` when the hour of the day falls outside every
 * slot: at 3:00 in the morning no meal is expected, and the screen then
 * offers the snack and the manual entry, because a user always has the right
 * to log a meal whenever they want.
 *
 * @param input The slots of the day and the hour of the day.
 */
export function currentMealSlot(input: MealSlotInput): MealType | null {
  const logged = new Set(input.loggedSlots ?? []);
  const hour = clampHour(input.hour);

  const expected = slotOfHour(hour);

  if (!expected) {
    return null;
  }

  if (!logged.has(expected)) {
    return expected;
  }

  /**
   * The next slot of the day that is still to come.
   *
   * The user already ate the meal of the hour, so the day asks for the next
   * one. When every slot of the day is logged, the engine returns the slot
   * of the hour: the user may still want to add a dish to that meal.
   */
  const later = DAY_MEAL_SLOTS.filter(
    (slot) =>
      !logged.has(slot) && SLOT_OPEN_HOUR[slot] > SLOT_OPEN_HOUR[expected],
  );

  return later.at(0) ?? expected;
}

/**
 * The slots of the day that are still to come.
 *
 * The screen uses them to show what the day still asks for, next to the one
 * action it proposes. A slot that closed is not to come any more: the day
 * moved on.
 *
 * @param input The slots of the day and the hour of the day.
 */
export function remainingMealSlots(input: MealSlotInput): MealType[] {
  const logged = new Set(input.loggedSlots ?? []);
  const hour = clampHour(input.hour);

  return DAY_MEAL_SLOTS.filter(
    (slot) => !logged.has(slot) && SLOT_CLOSE_HOUR[slot] > hour,
  );
}

/**
 * The hour of a moment, in the time zone of the user.
 *
 * The helper keeps the clients from each building the hour of the day in
 * their own way, which is how a lunch becomes a dinner on one platform and
 * not on the other.
 *
 * @param moment The moment, in any time zone.
 * @param timeZone The time zone of the user, as an IANA name.
 */
export function hourInTimeZone(
  moment: Date,
  timeZone: string,
): number | null {
  try {
    const formatted = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone,
    }).format(moment);

    const parsed = Number.parseInt(formatted, 10);

    return Number.isFinite(parsed) ? parsed % 24 : null;
  } catch {
    // An unknown time zone falls back to the hour of the device.
    return moment.getHours();
  }
}
