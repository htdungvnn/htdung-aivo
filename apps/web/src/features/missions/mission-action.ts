import type { DailyMission, MissionKind, QuickActionId } from "@aivo/types";

/**
 * Where a mission that the data completes by itself is logged.
 *
 * A mission the user cannot tick off is completed when the recorded data
 * reaches its target. The action leads to the screen that records that data.
 * A kind that has no screen gets no action.
 */
export type MissionAction = {
  /** The quick action whose label names the action. */
  labelAction: Extract<QuickActionId, "log_food" | "start_workout" | "log_weight">;
  href: string;
};

const FOOD: MissionAction = {
  labelAction: "log_food",
  href: "/plan/nutrition/log",
};

const WORKOUT: MissionAction = {
  labelAction: "start_workout",
  href: "/plan/workout",
};

const WEIGHT: MissionAction = {
  labelAction: "log_weight",
  href: "/profile/personal",
};

const ACTIONS: Partial<Record<MissionKind, MissionAction>> = {
  LOG_BREAKFAST: FOOD,
  LOG_LUNCH: FOOD,
  LOG_DINNER: FOOD,
  LOG_ALL_MEALS: FOOD,
  CALORIE_TARGET: FOOD,
  PROTEIN_TARGET: FOOD,
  VEGETABLES_TWICE: FOOD,
  WORKOUT_COMPLETE: WORKOUT,
  WORKOUT_MINUTES: WORKOUT,
  RECORD_WEIGHT: WEIGHT,
};

/**
 * Resolve the action of a mission.
 *
 * @returns The action, or `null` when the mission is manual, finished or
 * has no screen that records its data.
 */
export function missionAction(mission: DailyMission): MissionAction | null {
  if (mission.manual || mission.status === "COMPLETED") {
    return null;
  }

  return ACTIONS[mission.kind] ?? null;
}
