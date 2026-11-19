/**
 * Shared daily mission and streak contracts for AIVO.
 *
 * These types are the stable cross-application surface of the daily missions
 * and the streak. The API owns the authoritative state and every number; the
 * clients only render what the API returns and never calculate an XP value,
 * a daily goal or a streak themselves.
 */

/** The family a mission belongs to. */
export type MissionType =
  | "WORKOUT"
  | "NUTRITION"
  | "RECOVERY"
  | "HABIT"
  | "AI";

/** How hard the mission is. */
export type MissionDifficulty = "EASY" | "MEDIUM" | "HARD";

/** The lifecycle of a mission. */
export type MissionStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "SKIPPED"
  | "FAILED";

/** Where the mission comes from. */
export type MissionSource = "SYSTEM" | "PLAN" | "AI" | "USER" | "HEALTH_DATA";

/**
 * The kind of a mission.
 *
 * The kind is what the clients localize: the server sends the kind and the
 * numbers of the mission, and the dictionary turns them into a sentence in
 * the language of the visitor.
 */
export type MissionKind =
  | "MORNING_CHECK_IN"
  | "EVENING_CHECK_IN"
  | "RECOVERY_CHECK_IN"
  | "LOG_BREAKFAST"
  | "LOG_LUNCH"
  | "LOG_DINNER"
  | "LOG_ALL_MEALS"
  | "CALORIE_TARGET"
  | "PROTEIN_TARGET"
  | "VEGETABLES_TWICE"
  | "WATER_TARGET"
  | "WORKOUT_COMPLETE"
  | "WORKOUT_MINUTES"
  | "MOBILITY"
  | "STEPS"
  | "SLEEP_TARGET"
  | "RECORD_WEIGHT"
  | "REST_DAY";

/** The unit a mission target is expressed in. */
export type MissionUnit =
  | "COUNT"
  | "MINUTES"
  | "STEPS"
  | "GRAMS"
  | "KCAL"
  | "MILLILITERS"
  | "HOURS";

/** One mission of a day. */
export type DailyMission = {
  id: string;
  /** The local day of the mission, as `YYYY-MM-DD`. */
  date: string;
  kind: MissionKind;
  type: MissionType;
  /** The value the mission asks for. */
  target: number;
  /** The value the recorded data shows. */
  currentValue: number;
  unit: MissionUnit;
  difficulty: MissionDifficulty;
  /** The XP the mission awards when it is completed. */
  xpReward: number;
  status: MissionStatus;
  source: MissionSource;
  /** True when the mission can only be completed by the user. */
  manual: boolean;
  completedAt: string | null;
};

/** The progress of a day towards the daily goal. */
export type DailyProgress = {
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  earnedXp: number;
  requiredXp: number;
  totalAvailableXp: number;
  goalCompleted: boolean;
  perfectDay: boolean;
  /**
   * True when a streak freeze protected the day.
   *
   * A protected day is a healthy day the user did not finish: the streak
   * stayed where it was instead of being reset.
   */
  protected: boolean;
  completedMissionCount: number;
  totalMissionCount: number;
  /**
   * The mission XP still missing to reach the daily goal; `0` once reached.
   * Sent with the progress of today. Optional for backward compatibility.
   */
  remainingXp?: number;
  /**
   * The fewest pending missions whose XP covers `remainingXp`, or `null`
   * when the pending missions cannot cover it.
   */
  missionsNeeded?: number | null;
};

/** The state of a day in the streak calendar. */
export type StreakDayState =
  | "COMPLETED"
  | "PROTECTED"
  | "MISSED"
  | "PENDING"
  | "FUTURE";

/** One day of the streak calendar. */
export type StreakDay = {
  date: string;
  state: StreakDayState;
  earnedXp: number;
  requiredXp: number;
  goalCompleted: boolean;
  perfectDay: boolean;
  /** The number of missions the day carried. */
  missionCount: number;
  /** The number of missions that were completed. */
  completedMissionCount: number;
};

/** The streak of a user. */
export type UserStreak = {
  currentStreak: number;
  longestStreak: number;
  /** The last day the user reached the daily goal, as `YYYY-MM-DD`. */
  lastSuccessfulDate: string | null;
  /** The number of streak freezes the user holds. */
  streakFreezeCount: number;
  totalSuccessfulDays: number;
  totalPerfectDays: number;
  /** The XP the user earned since the beginning. */
  lifetimeXp: number;
};

/** A milestone of the streak. */
export type StreakMilestone = {
  days: number;
  reached: boolean;
};

/** The level of a user, derived from the lifetime XP. */
export type LevelInfo = {
  level: number;
  /** The kind of level, as one of the titles of the level ladder. */
  title: "BEGINNER" | "CONSISTENT" | "ACTIVE" | "DEDICATED" | "ATHLETE" | "ELITE";
  lifetimeXp: number;
  /** The XP the next level starts at. */
  nextLevelXp: number | null;
};

/** The summary of the streak of a user. */
export type StreakSummary = {
  streak: UserStreak;
  /** The next milestone that was not reached yet. */
  nextMilestone: StreakMilestone | null;
  /** The milestones that were already reached. */
  reachedMilestones: StreakMilestone[];
  level: LevelInfo;
};

/** The response of `GET /missions/today`. */
export type DailyMissionsResponse = {
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  missions: DailyMission[];
  progress: DailyProgress;
  streak: StreakSummary;
  /** True when the day was settled because the day ended. */
  settled: boolean;
  updatedAt: string;
};

/** The response of `GET /missions/calendar`. */
export type StreakCalendarResponse = {
  from: string;
  to: string;
  days: StreakDay[];
  streak: StreakSummary;
};

/** The response of `GET /missions/streak`. */
export type StreakDetailResponse = StreakSummary;

/** The response of `POST /missions/:id/complete`. */
export type CompleteMissionResponse = {
  mission: DailyMission;
  progress: DailyProgress;
  streak: StreakSummary;
};

/**
 * Stable, public mission error codes.
 *
 * These are safe to expose to clients. Internal failures must always map to
 * `MISSIONS_INTERNAL_ERROR` instead of leaking implementation details.
 */
export type MissionsErrorCode =
  | "INVALID_REQUEST"
  | "MISSION_NOT_FOUND"
  | "MISSION_ALREADY_COMPLETED"
  | "MISSIONS_INTERNAL_ERROR";
