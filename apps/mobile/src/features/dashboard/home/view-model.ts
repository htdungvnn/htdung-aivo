import type {
  AnalysisInsight,
  DashboardMacro,
  DashboardResponse,
  DailyMission,
  Meal,
  ScheduleItem,
  StreakDay,
} from "@aivo/types";
import type { TranslationKey } from "@aivo/i18n";

/**
 * The view model of the Home dashboard.
 *
 * The server sends the kind of a statement and the numbers it is based on,
 * never a sentence. The view model turns those into the translation keys and
 * the values the dictionary interpolates, so the sentence is written in the
 * language of the visitor.
 *
 * The view model never calculates a metric. It only reads the numbers the
 * server sent and names them.
 */

/**
 * The status of a ring of the day.
 */
export type RingStatus = "good" | "close" | "behind";

/**
 * The label of a ring of the day.
 */
export type RingLabel = "calories" | "nutrition" | "workout";

/**
 * One ring of the day.
 */
export type DayRing = {
  /** The metric the ring shows. */
  id: RingLabel;
  /** The number in the middle, already formatted. */
  value: string;
  /** The line under the number, such as "/ 2,265 kcal". */
  caption?: string;
  /** The name of the ring, under it. */
  label: string;
  /** The state of the ring against its target. */
  status: RingStatus;
  /** The state of the ring, already written for the visitor. */
  statusLabel: string;
  /** The progress the server sent, from 0 to 1. */
  progress: number | null;
  /** The color of the ring, from the palette of the Home. */
  color: string;
};

/**
 * The status of a progress against its target.
 *
 * The thresholds are the same ones the brief of the dashboard uses, so a
 * metric reads the same everywhere in the app.
 */
export function ringStatus(progress: number | null): RingStatus {
  if (progress === null) {
    return "behind";
  }

  if (progress >= 0.9) {
    return "good";
  }

  return progress >= 0.6 ? "close" : "behind";
}

/**
 * The key of the status of a ring.
 */
export function ringStatusKey(status: RingStatus): TranslationKey {
  switch (status) {
    case "good":
      return "dashboard.home.status.good";
    case "close":
      return "dashboard.home.status.close";
    default:
      return "dashboard.home.status.behind";
  }
}

/**
 * One macro of the day, as the card of the nutrition shows it.
 */
export type MacroTile = {
  /** The metric the tile shows. */
  id: DashboardMacro["id"];
  /** The name of the macro. */
  label: string;
  /** The value and the target, already formatted. */
  value: string;
  /** The progress the server sent, from 0 to 1. */
  progress: number | null;
  /** The color of the tile, from the palette of the Home. */
  color: string;
};

/**
 * The key of the name of a macro.
 */
export function macroKey(id: DashboardMacro["id"]): TranslationKey {
  switch (id) {
    case "protein":
      return "dashboard.card.protein";
    case "carbohydrates":
      return "dashboard.card.carbohydrates";
    default:
      return "dashboard.card.fat";
  }
}

/**
 * One row of the week, as the history of the week shows it.
 */
export type WeekDayRow = {
  /** The day of the week, as a short label. */
  label: string;
  /** The state of the day, as the server sent it. */
  state: StreakDay["state"];
  /** The day of the month, for the accessible name. */
  date: string;
};

/**
 * One day of the week, as the history of the week shows it.
 */
export type WeekDay = {
  /** The state of the day. */
  state: StreakDay["state"];
  /** The short label of the day, such as "T2". */
  label: string;
  /** The full date, for the accessible name. */
  date: string;
  /** True when the day is the day the user is on. */
  isToday: boolean;
};

/**
 * The short label of a day of the week.
 *
 * The label is the first letter of the Vietnamese name of the weekday, the
 * way a Vietnamese calendar writes it.
 */
const VIETNAMESE_WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

/**
 * The short label of a day of the week.
 *
 * @param dateKey the day, as `YYYY-MM-DD`.
 */
export function weekdayLabel(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00Z`);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return VIETNAMESE_WEEKDAYS[date.getUTCDay()] ?? "";
}

/**
 * The days of the week, as the history of the week shows them.
 */
export function weekDays(days: StreakDay[], today: string): WeekDay[] {
  return days.map((day) => ({
    state: day.state,
    label: weekdayLabel(day.date),
    date: day.date,
    isToday: day.date === today,
  }));
}

/**
 * The key of the state of a day of the calendar.
 */
export function weekDayStateKey(state: StreakDay["state"]): TranslationKey {
  return `missions.calendar.${state.toLowerCase()}` as TranslationKey;
}

/**
 * The meal of the day that the card of the nutrition shows.
 *
 * The card shows the meal that was logged last, so the user sees the dish
 * they just recorded instead of the first one of the day.
 */
export function latestMeal(meals: Meal[]): Meal | null {
  if (meals.length === 0) {
    return null;
  }

  return (
    [...meals].sort((a, b) => b.consumedAt.localeCompare(a.consumedAt))[0] ?? null
  );
}

/**
 * The name of a meal, as the card of the nutrition shows it.
 *
 * A meal carries its foods, so the name is the name of the first food. A
 * meal without a food has no name to show.
 */
export function mealName(meal: Meal): string {
  return meal.foods[0]?.name ?? "";
}

/**
 * The kind of the source of a meal, as the card of the nutrition shows it.
 */
export function mealSourceKey(source: Meal["source"]): TranslationKey | null {
  switch (source) {
    case "SCAN":
      return "dashboard.home.meal.source.scan";
    case "MEAL_PLAN":
      return "dashboard.home.meal.source.plan";
    default:
      return null;
  }
}

/**
 * The key of the name of a meal of the day.
 */
export function mealTypeKey(type: Meal["type"]): TranslationKey {
  switch (type) {
    case "BREAKFAST":
      return "dashboard.home.meal.type.breakfast";
    case "LUNCH":
      return "dashboard.home.meal.type.lunch";
    case "DINNER":
      return "dashboard.home.meal.type.dinner";
    default:
      return "dashboard.home.meal.type.snack";
  }
}

/**
 * The item of the plan of the day that the card of the workout shows.
 *
 * The card shows the workout of the day, because the workout is the one
 * activity of the day the user starts.
 */
export function workoutOfDay(items: ScheduleItem[]): ScheduleItem | null {
  const workout = items.find(
    (item) => item.type === "WORKOUT" && item.status !== "CANCELLED",
  );

  return workout ?? null;
}

/**
 * The key of the copy of the title of an item of the plan.
 */
export function scheduleTitleKey(item: ScheduleItem): TranslationKey | null {
  return item.titleKey ? (item.titleKey as TranslationKey) : null;
}

/**
 * The mission of the day, as the card of the missions shows it.
 */
export type MissionRow = {
  /** The mission, as the server sent it. */
  mission: DailyMission;
  /** True when the mission is done. */
  done: boolean;
  /** The name of the mission. */
  title: string;
  /** The progress of the mission, already formatted. */
  progress: string;
  /** The XP the mission awards. */
  xp: string;
  /** True when the user can complete the mission by hand. */
  manual: boolean;
};

/**
 * The key of the name of a mission.
 */
export function missionTitleKey(kind: string): TranslationKey {
  return `missions.kind.${kind}` as TranslationKey;
}

/**
 * The insight of the period, as the card of the AI shows it.
 */
export type InsightRow = {
  /** The insight, as the server sent it. */
  insight: AnalysisInsight;
};

/**
 * The progress of the week, as the history of the week shows it.
 */
export type WeekProgress = {
  /** The days that reached the goal, over the days of the week. */
  reached: number;
  /** The number of days of the week. */
  total: number;
  /** The text of the progress, already formatted. */
  label: string;
};

/**
 * The progress of the week, from the days of the calendar.
 *
 * A day that has not happened yet never counts as a day that reached the
 * goal, and a day without data stays a day without data.
 */
export function weekProgress(days: StreakDay[]): WeekProgress {
  const reached = days.filter((day) => day.goalCompleted).length;

  return { reached, total: days.length, label: `${reached}/${days.length}` };
}

/**
 * The change of the weight of the period, as the card of the body shows it.
 */
export function weightChange(
  dashboard: DashboardResponse,
): { value: string; direction: "up" | "down" | "flat" } | null {
  const change = dashboard.body.change;

  if (change === null) {
    return null;
  }

  const rounded = Math.round(change * 10) / 10;

  return {
    value: `${rounded > 0 ? "+" : ""}${rounded} kg`,
    direction: rounded > 0 ? "up" : rounded < 0 ? "down" : "flat",
  };
}
