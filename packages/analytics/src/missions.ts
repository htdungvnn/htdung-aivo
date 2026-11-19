/**
 * The daily mission engine.
 *
 * The engine turns the plan of a user, the data the user recorded and the
 * state of the recovery into the missions of a day, the XP of that day, the
 * daily goal and the streak.
 *
 * Everything here is pure: it takes a day and the data of that day and
 * returns the missions, the progress and the streak. It never reads a clock,
 * never reads a database and never asks a model for a number. A model may
 * explain a mission, but it may never award XP, complete a mission or change
 * a streak.
 *
 * Two rules shape the whole engine:
 *
 * 1. A user does not have to complete every mission to reach the daily goal.
 *    The goal is a share of the XP the day offers, so a single impossible
 *    mission never breaks the streak.
 * 2. A rest day is a healthy day. A day the plan declares as a rest day
 *    carries recovery missions instead of a workout, so following the plan
 *    keeps the streak.
 */

import type {
  DailyMission,
  DailyProgress,
  Goal,
  MissionDifficulty,
  MissionKind,
  MissionSource,
  MissionStatus,
  MissionType,
  MissionUnit,
  StreakDay,
  StreakDayState,
  StreakMilestone,
  LevelInfo,
} from "@aivo/types";

/** The XP a mission of a difficulty awards. */
export const MISSION_XP: Record<MissionDifficulty, number> = {
  EASY: 10,
  MEDIUM: 20,
  HARD: 40,
};

/** The XP the daily goal awards as a bonus. */
export const DAILY_GOAL_BONUS_XP = 20;

/** The XP a perfect day awards as a bonus. */
export const PERFECT_DAY_BONUS_XP = 50;

/**
 * The share of the XP of the day a user has to earn to reach the daily goal.
 *
 * The share is a half, so the goal never asks for every mission.
 */
export const DAILY_GOAL_SHARE = 0.5;

/** The XP the daily goal always requires, even for a light day. */
export const MINIMUM_DAILY_XP = 10;

/**
 * The number of successful days between two streak freezes.
 */
export const FREEZE_EVERY_SUCCESSFUL_DAYS = 7;

/**
 * The number of streak freezes a user may hold.
 */
export const MAX_STREAK_FREEZES = 2;

/**
 * The milestones of the streak.
 *
 * The list is exported so that the clients and the tests can never fall out
 * of sync with the engine.
 */
export const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 180, 365] as const;

/**
 * The XP every level of the ladder starts at.
 *
 * The level is calculated from the lifetime XP and never resets.
 */
export const LEVEL_THRESHOLDS = [
  { level: 1, xp: 0, title: "BEGINNER" },
  { level: 5, xp: 500, title: "CONSISTENT" },
  { level: 10, xp: 2_000, title: "ACTIVE" },
  { level: 20, xp: 6_000, title: "DEDICATED" },
  { level: 30, xp: 15_000, title: "ATHLETE" },
  { level: 50, xp: 30_000, title: "ELITE" },
] as const;

/**
 * The number of missions a user can handle in a day.
 *
 * A new user is never overwhelmed: the missions of the day are cut to the
 * budget of the experience of the user.
 */
export const MISSION_BUDGET: Record<
  "BEGINNER" | "REGULAR" | "ADVANCED",
  number
> = {
  BEGINNER: 4,
  REGULAR: 5,
  ADVANCED: 6,
};

/** The inputs the mission generation reads. */
export type MissionGenerationInput = {
  /** The local day of the missions, as `YYYY-MM-DD`. */
  date: string;
  /**
   * True when the user has a plan.
   *
   * A user without a plan has no missions: a day without missions is
   * neutral, so a new user never loses a streak they never had.
   */
  hasPlan: boolean;
  /** The primary goal of the user. */
  goal: Goal | null;
  /** The number of training days of the plan. */
  trainingDaysPerWeek: number;
  /** The length of a session of the plan, in minutes. */
  sessionMinutes: number;
  /** The daily step target of the plan. */
  dailySteps: number | null;
  /** The daily protein target of the plan, in grams. */
  proteinTargetGrams: number | null;
  /** The daily calorie target of the plan. */
  calorieTarget: number | null;
  /**
   * True when a source of steps is connected.
   *
   * A step mission is only generated when a platform can record the steps
   * of the user. Without one, the mission would ask for a number nobody can
   * produce, and it would silently fail every day.
   */
  stepsTracked: boolean;
  /** True when the plan declares the day as a rest day. */
  restDay: boolean;
  /** The experience of the user, which decides the budget of the day. */
  experience: "BEGINNER" | "REGULAR" | "ADVANCED";
};

/**
 * The data a day recorded.
 *
 * The engine only reads what the product can actually observe. A value that
 * is `null` means "not recorded", never "zero".
 */
export type MissionObservationInput = {
  /** The number of meals that were logged, without the snacks. */
  loggedMeals: number;
  /** The protein that was consumed, in grams. */
  proteinGrams: number | null;
  /** The calories that were consumed. */
  calories: number | null;
  /** The minutes that were trained. */
  workoutMinutes: number | null;
  /** The number of sessions that were completed. */
  workoutSessions: number | null;
  /** The number of steps that were recorded. */
  steps: number | null;
  /** True when the weight of the user was recorded. */
  weightRecorded: boolean;
  /** The kinds of the missions the user completed by hand. */
  manualCompletions: MissionKind[];
};

/**
 * The days a rule applies to.
 *
 * A rest day never carries a workout mission and a training day never
 * carries the recovery missions that replace it. The two lists are explicit,
 * so a rest day is always a healthy day and never a day with a missing
 * mission.
 */
export type MissionDay = "ANY" | "TRAINING" | "REST";

/**
 * The rule that produces one mission.
 */
export type MissionRule = {
  kind: MissionKind;
  type: MissionType;
  unit: MissionUnit;
  difficulty: MissionDifficulty;
  source: MissionSource;
  /**
   * True when only the user can complete the mission.
   *
   * A mission that a platform can verify is never completed by hand, so a
   * user cannot claim a step count they never walked.
   */
  manual: boolean;
  /**
   * The days the mission applies to.
   */
  appliesOn: MissionDay;
  /**
   * The priority of the mission.
   *
   * The higher the priority, the earlier the mission is kept when the
   * budget of the day cuts the list.
   */
  priority: number;
  /**
   * The target of the mission.
   *
   * @returns The target, or `null` when the mission does not apply to the
   * day and must not be generated.
   */
  target: (input: MissionGenerationInput) => number | null;
  /**
   * The value the recorded data shows.
   *
   * @returns The value, or `null` when the data does not exist yet.
   */
  currentValue: (observation: MissionObservationInput) => number | null;
  /**
   * Decide whether the mission is completed.
   */
  isComplete: (
    currentValue: number,
    target: number,
    observation: MissionObservationInput,
  ) => boolean;
};

/**
 * The rules of the missions.
 *
 * The list is sorted by priority. The habits of the day come first, so a
 * user is never overwhelmed and always keeps the small wins.
 */
export const MISSION_RULES: MissionRule[] = [
  {
    kind: "MORNING_CHECK_IN",
    type: "HABIT",
    unit: "COUNT",
    difficulty: "EASY",
    source: "SYSTEM",
    manual: true,
    appliesOn: "ANY",
    priority: 100,
    target: () => 1,
    currentValue: (observation) =>
      observation.manualCompletions.includes("MORNING_CHECK_IN") ? 1 : 0,
    isComplete: (currentValue) => currentValue >= 1,
  },
  {
    kind: "WORKOUT_MINUTES",
    type: "WORKOUT",
    unit: "MINUTES",
    difficulty: "HARD",
    source: "PLAN",
    manual: false,
    appliesOn: "TRAINING",
    priority: 95,
    target: (input) => input.sessionMinutes,
    currentValue: (observation) => observation.workoutMinutes,
    isComplete: (currentValue, target) => currentValue >= target,
  },
  {
    kind: "LOG_ALL_MEALS",
    type: "NUTRITION",
    unit: "COUNT",
    difficulty: "MEDIUM",
    source: "PLAN",
    manual: false,
    appliesOn: "ANY",
    priority: 90,
    target: () => 3,
    currentValue: (observation) => observation.loggedMeals,
    isComplete: (currentValue, target) => currentValue >= target,
  },
  {
    kind: "PROTEIN_TARGET",
    type: "NUTRITION",
    unit: "GRAMS",
    difficulty: "MEDIUM",
    source: "PLAN",
    manual: false,
    appliesOn: "ANY",
    priority: 85,
    target: (input) => input.proteinTargetGrams,
    currentValue: (observation) => observation.proteinGrams,
    isComplete: (currentValue, target) => currentValue >= target,
  },
  {
    kind: "MOBILITY",
    type: "RECOVERY",
    unit: "MINUTES",
    difficulty: "EASY",
    source: "PLAN",
    manual: true,
    appliesOn: "REST",
    priority: 84,
    target: () => 10,
    currentValue: (observation) =>
      observation.manualCompletions.includes("MOBILITY") ? 10 : 0,
    isComplete: (currentValue, target) => currentValue >= target,
  },
  {
    kind: "REST_DAY",
    type: "RECOVERY",
    unit: "COUNT",
    difficulty: "MEDIUM",
    source: "PLAN",
    manual: true,
    appliesOn: "REST",
    priority: 83,
    target: () => 1,
    currentValue: (observation) =>
      observation.manualCompletions.includes("REST_DAY") ? 1 : 0,
    isComplete: (currentValue) => currentValue >= 1,
  },
  {
    kind: "WORKOUT_COMPLETE",
    type: "WORKOUT",
    unit: "COUNT",
    difficulty: "HARD",
    source: "PLAN",
    manual: false,
    appliesOn: "TRAINING",
    priority: 80,
    target: () => 1,
    currentValue: (observation) => observation.workoutSessions,
    isComplete: (currentValue, target) => currentValue >= target,
  },
  {
    kind: "EVENING_CHECK_IN",
    type: "HABIT",
    unit: "COUNT",
    difficulty: "EASY",
    source: "SYSTEM",
    manual: true,
    appliesOn: "ANY",
    priority: 70,
    target: () => 1,
    currentValue: (observation) =>
      observation.manualCompletions.includes("EVENING_CHECK_IN") ? 1 : 0,
    isComplete: (currentValue) => currentValue >= 1,
  },
  {
    kind: "CALORIE_TARGET",
    type: "NUTRITION",
    unit: "KCAL",
    difficulty: "MEDIUM",
    source: "PLAN",
    manual: false,
    appliesOn: "ANY",
    priority: 65,
    target: (input) => input.calorieTarget,
    currentValue: (observation) => observation.calories,
    isComplete: (currentValue, target) =>
      currentValue >= target * 0.95 && currentValue <= target * 1.05,
  },
  {
    kind: "STEPS",
    type: "HABIT",
    unit: "STEPS",
    difficulty: "MEDIUM",
    source: "PLAN",
    manual: true,
    appliesOn: "ANY",
    priority: 55,
    target: (input) => (input.stepsTracked ? input.dailySteps : null),
    currentValue: (observation) => observation.steps,
    isComplete: (currentValue, target) => currentValue >= target,
  },
  {
    kind: "RECOVERY_CHECK_IN",
    type: "RECOVERY",
    unit: "COUNT",
    difficulty: "EASY",
    source: "SYSTEM",
    manual: true,
    appliesOn: "ANY",
    priority: 45,
    target: () => 1,
    currentValue: (observation) =>
      observation.manualCompletions.includes("RECOVERY_CHECK_IN") ? 1 : 0,
    isComplete: (currentValue) => currentValue >= 1,
  },
  {
    kind: "RECORD_WEIGHT",
    type: "HABIT",
    unit: "COUNT",
    difficulty: "EASY",
    source: "SYSTEM",
    manual: false,
    appliesOn: "ANY",
    priority: 40,
    target: () => 1,
    currentValue: (observation) => (observation.weightRecorded ? 1 : 0),
    isComplete: (currentValue) => currentValue >= 1,
  },
];

/**
 * The identifier of a mission.
 *
 * The identifier is derived from the day and the kind, so the generation of
 * a day is idempotent: the same day always produces the same missions.
 */
export function missionId(userId: string, date: string, kind: MissionKind): string {
  return `${userId}:${date}:${kind}`;
}

/**
 * Generate the missions of a day.
 *
 * The missions are cut to the budget of the user, so a new user is never
 * overwhelmed. The missions that are cut are the ones with the lowest
 * priority, so the habits of the day are kept.
 */
export function generateMissions(
  userId: string,
  input: MissionGenerationInput,
): DailyMission[] {
  if (!input.hasPlan) {
    return [];
  }

  const budget = MISSION_BUDGET[input.experience];
  const day: MissionDay = input.restDay ? "REST" : "TRAINING";

  const candidates = MISSION_RULES.filter(
    (rule) => rule.appliesOn === "ANY" || rule.appliesOn === day,
  )
    .sort((left, right) => right.priority - left.priority)
    .map((rule) => ({ rule, target: rule.target(input) }))
    .filter(
      (candidate): candidate is { rule: MissionRule; target: number } =>
        candidate.target !== null && candidate.target > 0,
    );

  return candidates.slice(0, budget).map(({ rule, target }) => ({
    id: missionId(userId, input.date, rule.kind),
    date: input.date,
    kind: rule.kind,
    type: rule.type,
    target,
    currentValue: 0,
    unit: rule.unit,
    difficulty: rule.difficulty,
    xpReward: MISSION_XP[rule.difficulty],
    status: "PENDING",
    source: rule.source,
    manual: rule.manual,
    completedAt: null,
  }));
}

/**
 * Evaluate the missions of a day against the data the day recorded.
 *
 * A mission the data cannot show yet stays pending: it is not failed before
 * the day ended.
 */
export function evaluateMissions(
  missions: DailyMission[],
  observation: MissionObservationInput,
): DailyMission[] {
  return missions.map((mission) => {
    const rule = MISSION_RULES.find((candidate) => candidate.kind === mission.kind);

    if (!rule) {
      return mission;
    }

    const currentValue = rule.currentValue(observation);

    if (currentValue === null) {
      return { ...mission, status: "PENDING" };
    }

    const completed = rule.isComplete(currentValue, mission.target, observation);

    const status: MissionStatus = completed
      ? "COMPLETED"
      : currentValue > 0
        ? "IN_PROGRESS"
        : "PENDING";

    return {
      ...mission,
      currentValue,
      status,
      completedAt: completed ? mission.completedAt : null,
    };
  });
}

/**
 * The progress of a day towards the daily goal.
 *
 * The required XP is a share of the XP the day offers, so the goal never
 * asks for every mission. A day without missions has no goal: it is neutral
 * and never breaks a streak.
 */
export function summarizeProgress(
  date: string,
  missions: DailyMission[],
  options: { dailyGoalBonusXp?: number; perfectDayBonusXp?: number } = {},
): DailyProgress {
  const totalMissionCount = missions.length;
  const completedMissionCount = missions.filter(
    (mission) => mission.status === "COMPLETED",
  ).length;

  const missionXp = missions
    .filter((mission) => mission.status === "COMPLETED")
    .reduce((sum, mission) => sum + mission.xpReward, 0);

  const totalAvailableXp = missions.reduce(
    (sum, mission) => sum + mission.xpReward,
    0,
  );

  if (totalMissionCount === 0) {
    return {
      date,
      earnedXp: 0,
      requiredXp: 0,
      totalAvailableXp: 0,
      goalCompleted: false,
      perfectDay: false,
      protected: false,
      completedMissionCount: 0,
      totalMissionCount: 0,
    };
  }

  const requiredXp = Math.max(
    MINIMUM_DAILY_XP,
    Math.floor((totalAvailableXp * DAILY_GOAL_SHARE) / 10) * 10,
  );

  const perfectDay = completedMissionCount === totalMissionCount;

  const dailyGoalBonusXp = options.dailyGoalBonusXp ?? DAILY_GOAL_BONUS_XP;
  const perfectDayBonusXp = options.perfectDayBonusXp ?? PERFECT_DAY_BONUS_XP;

  const earnedXp =
    missionXp +
    (missionXp >= requiredXp ? dailyGoalBonusXp : 0) +
    (perfectDay ? perfectDayBonusXp : 0);

  return {
    date,
    earnedXp,
    requiredXp,
    totalAvailableXp,
    goalCompleted: missionXp >= requiredXp,
    perfectDay,
    protected: false,
    completedMissionCount,
    totalMissionCount,
  };
}

/** What is left before the daily goal is reached. */
export type DailyGoalGap = {
  /** The mission XP still missing to reach the goal. `0` once reached. */
  remainingXp: number;
  /**
   * The smallest number of pending missions whose XP covers `remainingXp`,
   * or `null` when even every pending mission does not cover it.
   */
  missionsNeeded: number | null;
};

/**
 * The distance of a day from its daily goal.
 *
 * The goal is a share of the XP of the day, so the number of pending
 * missions overstates what the user must do. The gap counts the XP that is
 * missing and the fewest pending missions that cover it, taking the largest
 * rewards first.
 */
export function dailyGoalGap(
  missions: DailyMission[],
  requiredXp: number,
): DailyGoalGap {
  const missionXp = missions
    .filter((mission) => mission.status === "COMPLETED")
    .reduce((sum, mission) => sum + mission.xpReward, 0);

  const remainingXp = Math.max(0, requiredXp - missionXp);

  if (remainingXp === 0) {
    return { remainingXp: 0, missionsNeeded: 0 };
  }

  const pendingRewards = missions
    .filter((mission) => mission.status !== "COMPLETED")
    .map((mission) => mission.xpReward)
    .sort((left, right) => right - left);

  let covered = 0;

  for (const [index, reward] of pendingRewards.entries()) {
    covered += reward;

    if (covered >= remainingXp) {
      return { remainingXp, missionsNeeded: index + 1 };
    }
  }

  return { remainingXp, missionsNeeded: null };
}

/**
 * The state of the streak of a user.
 */
export type StreakState = {
  currentStreak: number;
  longestStreak: number;
  lastSuccessfulDate: string | null;
  streakFreezeCount: number;
  totalSuccessfulDays: number;
  totalPerfectDays: number;
  lifetimeXp: number;
  /** The last day the settlement evaluated. */
  lastEvaluatedDate: string | null;
};

/**
 * The streak of a user who never reached a daily goal.
 */
export const EMPTY_STREAK: StreakState = {
  currentStreak: 0,
  longestStreak: 0,
  lastSuccessfulDate: null,
  streakFreezeCount: 0,
  totalSuccessfulDays: 0,
  totalPerfectDays: 0,
  lifetimeXp: 0,
  lastEvaluatedDate: null,
};

/**
 * The outcome of the settlement of a day.
 */
export type DayOutcome = {
  date: string;
  state: StreakDayState;
  /** True when the day reached the daily goal. */
  success: boolean;
  /** True when a streak freeze protected the day. */
  freezeUsed: boolean;
  /** True when the day granted a streak freeze. */
  freezeGranted: boolean;
  /** The streak after the day. */
  streakAfter: number;
};

/**
 * Settle one day of the streak.
 *
 * The rules of the specification are applied in their order:
 *
 * - a day that reached the daily goal grows the streak;
 * - a day that missed the goal is protected by a streak freeze when one is
 *   available, and the streak stays where it is;
 * - a day that missed the goal without a freeze resets the streak;
 * - a day without missions is neutral: it neither grows nor breaks the
 *   streak.
 */
export function settleDay(
  state: StreakState,
  progress: DailyProgress | null,
): { state: StreakState; outcome: DayOutcome } {
  const date = progress?.date ?? state.lastEvaluatedDate ?? "";

  if (!progress || progress.totalMissionCount === 0) {
    return {
      state: { ...state, lastEvaluatedDate: date || state.lastEvaluatedDate },
      outcome: {
        date,
        state: "PENDING",
        success: false,
        freezeUsed: false,
        freezeGranted: false,
        streakAfter: state.currentStreak,
      },
    };
  }

  const lifetimeXp = state.lifetimeXp + progress.earnedXp;

  if (progress.goalCompleted) {
    const currentStreak = state.currentStreak + 1;
    const totalSuccessfulDays = state.totalSuccessfulDays + 1;

    const freezeGranted =
      totalSuccessfulDays % FREEZE_EVERY_SUCCESSFUL_DAYS === 0;

    const streakFreezeCount = freezeGranted
      ? Math.min(MAX_STREAK_FREEZES, state.streakFreezeCount + 1)
      : state.streakFreezeCount;

    return {
      state: {
        ...state,
        currentStreak,
        longestStreak: Math.max(state.longestStreak, currentStreak),
        lastSuccessfulDate: progress.date,
        streakFreezeCount,
        totalSuccessfulDays,
        totalPerfectDays:
          state.totalPerfectDays + (progress.perfectDay ? 1 : 0),
        lifetimeXp,
        lastEvaluatedDate: progress.date,
      },
      outcome: {
        date: progress.date,
        state: "COMPLETED",
        success: true,
        freezeUsed: false,
        freezeGranted,
        streakAfter: currentStreak,
      },
    };
  }

  if (state.streakFreezeCount > 0) {
    return {
      state: {
        ...state,
        streakFreezeCount: state.streakFreezeCount - 1,
        lifetimeXp,
        lastEvaluatedDate: progress.date,
      },
      outcome: {
        date: progress.date,
        state: "PROTECTED",
        success: false,
        freezeUsed: true,
        freezeGranted: false,
        streakAfter: state.currentStreak,
      },
    };
  }

  return {
    state: {
      ...state,
      currentStreak: 0,
      lifetimeXp,
      lastEvaluatedDate: progress.date,
    },
    outcome: {
      date: progress.date,
      state: "MISSED",
      success: false,
      freezeUsed: false,
      freezeGranted: false,
      streakAfter: 0,
    },
  };
}

/**
 * The level of a user, derived from the lifetime XP.
 *
 * The level never resets: it only grows with the XP the user earned.
 */
export function levelForXp(lifetimeXp: number): LevelInfo {
  let current: (typeof LEVEL_THRESHOLDS)[number] = LEVEL_THRESHOLDS[0];

  for (const threshold of LEVEL_THRESHOLDS) {
    if (lifetimeXp >= threshold.xp) {
      current = threshold;
    }
  }

  const next = LEVEL_THRESHOLDS.find((threshold) => threshold.xp > lifetimeXp);

  return {
    level: current.level,
    title: current.title,
    lifetimeXp,
    nextLevelXp: next ? next.xp : null,
  };
}

/**
 * The milestones of the streak of a user.
 */
export function streakMilestones(
  longestStreak: number,
): { nextMilestone: StreakMilestone | null; reachedMilestones: StreakMilestone[] } {
  const reachedMilestones: StreakMilestone[] = [];
  let nextMilestone: StreakMilestone | null = null;

  for (const days of STREAK_MILESTONES) {
    const milestone: StreakMilestone = { days, reached: longestStreak >= days };

    if (milestone.reached) {
      reachedMilestones.push(milestone);
    } else if (!nextMilestone) {
      nextMilestone = milestone;
    }
  }

  return { nextMilestone, reachedMilestones };
}

/**
 * Build the calendar of the streak.
 *
 * The calendar carries every day of the range, so a day the user never
 * opened the app is visible as a missed day and not as a gap.
 */
export function buildStreakCalendar(
  days: string[],
  progressByDate: Map<string, DailyProgress>,
  today: string,
): StreakDay[] {
  return days.map((date) => {
    const progress = progressByDate.get(date);

    if (!progress || progress.totalMissionCount === 0) {
      const state: StreakDayState = date > today ? "FUTURE" : "PENDING";

      return {
        date,
        state,
        earnedXp: 0,
        requiredXp: 0,
        goalCompleted: false,
        perfectDay: false,
        missionCount: 0,
        completedMissionCount: 0,
      };
    }

    const state: StreakDayState =
      date > today
        ? "FUTURE"
        : progress.goalCompleted
          ? "COMPLETED"
          : progress.protected
            ? "PROTECTED"
            : "MISSED";

    return {
      date,
      state,
      earnedXp: progress.earnedXp,
      requiredXp: progress.requiredXp,
      goalCompleted: progress.goalCompleted,
      perfectDay: progress.perfectDay,
      missionCount: progress.totalMissionCount,
      completedMissionCount: progress.completedMissionCount,
    };
  });
}
