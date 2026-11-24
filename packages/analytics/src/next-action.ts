/**
 * The next action of the day.
 *
 * The Home screen opens with nine equal cards. The user then has to read all
 * of them and decide what to do, which is the hardest decision of the day
 * and the one the user came to the app to avoid.
 *
 * The next action answers that question once, in one place: it is the single
 * thing the user should do next. The rules that pick it are deterministic, so
 * the same data always produces the same action and the two clients always
 * show the same one.
 *
 * The selection follows the order of the day of the user: the missions come
 * first, because the mission engine already produced them in the order they
 * should be done. The schedule comes second, because it carries the time of
 * the day. The food and the protein come third, and the coach is the last
 * resort.
 *
 * The module is pure. It reads the missions of the day, the activities of
 * the schedule and the state of the nutrition, and it returns the action
 * with the numbers it is based on. It never reads a clock, never reads a
 * database and never asks a model.
 */

import type {
  DailyMission,
  NextAction,
  NextActionKind,
  ScheduleItem,
} from "@aivo/types";

/**
 * The paths of the app the next action can open.
 *
 * The paths are written here and not in the clients, so the Web and the
 * Mobile app open the same place for the same action. Every path exists in
 * both clients.
 */
export const NEXT_ACTION_PATHS = {
  missions: "/plan/missions",
  plan: "/plan",
  workout: "/plan/workout",
  nutrition: "/plan/nutrition",
  nutritionLog: "/plan/nutrition/log",
  nutritionScan: "/plan/nutrition/capture",
  profile: "/profile/personal",
  coach: "/coach",
} as const;

/**
 * The kinds of mission that are about eating.
 *
 * A mission of eating is satisfied by a meal, so the action opens the diary
 * of the day and not the mission itself.
 */
const NUTRITION_MISSION_KINDS = new Set([
  "LOG_BREAKFAST",
  "LOG_LUNCH",
  "LOG_DINNER",
  "LOG_ALL_MEALS",
  "CALORIE_TARGET",
  "PROTEIN_TARGET",
  "VEGETABLES_TWICE",
  "WATER_TARGET",
]);

/**
 * The kinds of mission that are about the body.
 */
const BODY_MISSION_KINDS = new Set(["RECORD_WEIGHT"]);

/**
 * The protein that has to be missing before the protein is called out.
 *
 * Below this gap the action would be noise: a few grams of protein are not
 * worth an interruption of the day.
 */
export const PROTEIN_GAP_MINIMUM = 30;

/**
 * The input of the next action.
 *
 * Every part is optional: a user who has no plan yet has no missions, no
 * activities and no meals, and the engine still answers.
 */
export type NextActionInput = {
  /** The missions of the day, in the order the engine produced them. */
  missions?: DailyMission[];
  /** The activities of the day of the schedule. */
  scheduleItems?: ScheduleItem[];
  /** The number of meals the user logged today. */
  loggedMealCount?: number;
  /** The protein that is still missing today, in grams. */
  proteinRemainingGrams?: number | null;
};

/**
 * True when the activity still has to happen.
 *
 * A skipped, a missed or a cancelled activity is never "still to do": it
 * left the day already.
 */
function isPendingItem(item: ScheduleItem): boolean {
  return item.status === "PLANNED" || item.status === "IN_PROGRESS";
}

/**
 * The kind of action a mission leads to.
 */
function kindOfMission(mission: DailyMission): NextActionKind {
  if (BODY_MISSION_KINDS.has(mission.kind)) {
    return "log_weight";
  }

  if (NUTRITION_MISSION_KINDS.has(mission.kind)) {
    return "log_meal";
  }

  if (mission.type === "WORKOUT") {
    return "start_workout";
  }

  return "complete_mission";
}

/**
 * The path the action of a mission opens.
 */
function pathOfMission(mission: DailyMission): string {
  switch (kindOfMission(mission)) {
    case "log_weight":
      return NEXT_ACTION_PATHS.profile;
    case "log_meal":
      return NEXT_ACTION_PATHS.nutrition;
    case "start_workout":
      return NEXT_ACTION_PATHS.workout;
    default:
      return NEXT_ACTION_PATHS.missions;
  }
}

/**
 * The numbers a mission is based on.
 */
function valuesOfMission(mission: DailyMission): NextAction["values"] {
  return {
    current: Math.round(mission.currentValue),
    target: Math.round(mission.target),
    unit: mission.unit,
  };
}

/**
 * The action of an open mission.
 *
 * The mission that opens the day is the action. When the mission is about a
 * training and the schedule carries that training, the action carries the
 * length of the session instead of the target of the mission: the user is
 * about to train for a number of minutes, not for a number of reps.
 */
function actionOfMission(
  mission: DailyMission,
  workout: ScheduleItem | undefined,
): NextAction {
  const kind = kindOfMission(mission);

  if (kind === "start_workout" && workout) {
    return {
      kind,
      href: NEXT_ACTION_PATHS.workout,
      values: { current: workout.durationMinutes, unit: "minutes" },
      targetId: mission.id,
    };
  }

  return {
    kind,
    href: pathOfMission(mission),
    values: valuesOfMission(mission),
    targetId: mission.id,
  };
}

/**
 * The single thing the user should do next.
 *
 * The function returns `null` when the day carries no plan at all: an empty
 * day has nothing to propose, and the screen says so instead of inventing a
 * task.
 *
 * @param input The missions, the activities and the state of the day.
 */
export function buildNextAction(input: NextActionInput): NextAction | null {
  const missions = input.missions ?? [];
  const items = input.scheduleItems ?? [];

  // A day without a plan has nothing to propose.
  if (missions.length === 0 && items.length === 0) {
    return null;
  }

  const openMissions = missions.filter(
    (mission) => mission.status !== "COMPLETED",
  );

  const pendingWorkout = items.find(
    (item) => item.type === "WORKOUT" && isPendingItem(item),
  );

  /**
   * The day is complete when every mission of the day is done and nothing is
   * left in the schedule.
   *
   * A day that never had missions is not a complete day: the goal of the
   * day was never set, so nothing was reached.
   */
  if (
    missions.length > 0 &&
    openMissions.length === 0 &&
    !items.some(isPendingItem)
  ) {
    return {
      kind: "day_complete",
      href: NEXT_ACTION_PATHS.missions,
      values: {},
      targetId: null,
    };
  }

  /**
   * The first open mission of the day.
   *
   * The missions are already in the order the engine produced them, so the
   * first open one is the one the engine would propose first.
   */
  const firstMission = openMissions.at(0);

  if (firstMission) {
    return actionOfMission(firstMission, pendingWorkout);
  }

  /**
   * The training of the day.
   *
   * Every mission is done but the schedule still carries a workout: the
   * session is what is left.
   */
  if (pendingWorkout) {
    return {
      kind: "start_workout",
      href: NEXT_ACTION_PATHS.workout,
      values: { current: pendingWorkout.durationMinutes, unit: "minutes" },
      targetId: pendingWorkout.id,
    };
  }

  /**
   * The food of the day.
   *
   * A day without a meal is a day that has not started. The action opens the
   * diary, which is where the meal is written.
   */
  if ((input.loggedMealCount ?? 0) === 0) {
    return {
      kind: "log_meal",
      href: NEXT_ACTION_PATHS.nutrition,
      values: {},
      targetId: null,
    };
  }

  /**
   * The protein of the day.
   *
   * The action only exists when the user already ate: a protein that is
   * missing before the first meal is not a gap the user can close yet.
   */
  const proteinRemaining = input.proteinRemainingGrams ?? null;

  if (
    proteinRemaining !== null &&
    proteinRemaining >= PROTEIN_GAP_MINIMUM &&
    (input.loggedMealCount ?? 0) > 0
  ) {
    return {
      kind: "add_protein",
      href: NEXT_ACTION_PATHS.nutritionLog,
      values: { current: Math.round(proteinRemaining), unit: "g" },
      targetId: null,
    };
  }

  /**
   * The coach.
   *
   * The coach is always available, so it is the last resort: it never wins
   * against an action the user can do with one tap.
   */
  return {
    kind: "ask_coach",
    href: NEXT_ACTION_PATHS.coach,
    values: {},
    targetId: null,
  };
}
