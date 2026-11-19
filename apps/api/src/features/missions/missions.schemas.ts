import { z } from "zod";

import type {
  DailyMission,
  DailyProgress,
  LevelInfo,
  StreakDay,
  StreakMilestone,
  UserStreak,
} from "@aivo/types";

/**
 * The schemas of the responses of the daily missions.
 *
 * The API documents its responses with these schemas, and the clients can
 * use the same schemas to read an answer. A schema is declared against its
 * shared type, so a shape that drifts from the type is a compile error
 * rather than a wrong document.
 */

/** The kind of a mission. */
export const missionKindSchema = z.enum([
  "MORNING_CHECK_IN",
  "EVENING_CHECK_IN",
  "RECOVERY_CHECK_IN",
  "LOG_BREAKFAST",
  "LOG_LUNCH",
  "LOG_DINNER",
  "LOG_ALL_MEALS",
  "CALORIE_TARGET",
  "PROTEIN_TARGET",
  "VEGETABLES_TWICE",
  "WATER_TARGET",
  "WORKOUT_COMPLETE",
  "WORKOUT_MINUTES",
  "MOBILITY",
  "STEPS",
  "SLEEP_TARGET",
  "RECORD_WEIGHT",
  "REST_DAY",
]);

/** The schema of a mission. */
export const dailyMissionSchema: z.ZodType<DailyMission> = z.object({
  id: z.string(),
  date: z.string(),
  kind: missionKindSchema,
  type: z.enum(["WORKOUT", "NUTRITION", "RECOVERY", "HABIT", "AI"]),
  target: z.number(),
  currentValue: z.number(),
  unit: z.enum([
    "COUNT",
    "MINUTES",
    "STEPS",
    "GRAMS",
    "KCAL",
    "MILLILITERS",
    "HOURS",
  ]),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  xpReward: z.number(),
  status: z.enum([
    "PENDING",
    "IN_PROGRESS",
    "COMPLETED",
    "SKIPPED",
    "FAILED",
  ]),
  source: z.enum(["SYSTEM", "PLAN", "AI", "USER", "HEALTH_DATA"]),
  manual: z.boolean(),
  completedAt: z.string().nullable(),
});

/** The schema of the progress of a day. */
export const dailyProgressSchema: z.ZodType<DailyProgress> = z.object({
  date: z.string(),
  earnedXp: z.number(),
  requiredXp: z.number(),
  totalAvailableXp: z.number(),
  goalCompleted: z.boolean(),
  perfectDay: z.boolean(),
  protected: z.boolean(),
  completedMissionCount: z.number(),
  totalMissionCount: z.number(),
  remainingXp: z.number().optional(),
  missionsNeeded: z.number().nullable().optional(),
});

/** The schema of the streak of a user. */
export const userStreakSchema: z.ZodType<UserStreak> = z.object({
  currentStreak: z.number(),
  longestStreak: z.number(),
  lastSuccessfulDate: z.string().nullable(),
  streakFreezeCount: z.number(),
  totalSuccessfulDays: z.number(),
  totalPerfectDays: z.number(),
  lifetimeXp: z.number(),
});

/** The schema of a milestone of the streak. */
export const streakMilestoneSchema: z.ZodType<StreakMilestone> = z.object({
  days: z.number(),
  reached: z.boolean(),
});

/** The schema of the level of a user. */
export const levelInfoSchema: z.ZodType<LevelInfo> = z.object({
  level: z.number(),
  title: z.enum([
    "BEGINNER",
    "CONSISTENT",
    "ACTIVE",
    "DEDICATED",
    "ATHLETE",
    "ELITE",
  ]),
  lifetimeXp: z.number(),
  nextLevelXp: z.number().nullable(),
});

/** The schema of the summary of the streak. */
export const streakSummarySchema = z.object({
  streak: userStreakSchema,
  nextMilestone: streakMilestoneSchema.nullable(),
  reachedMilestones: z.array(streakMilestoneSchema),
  level: levelInfoSchema,
});

/** The schema of one day of the calendar. */
export const streakDaySchema: z.ZodType<StreakDay> = z.object({
  date: z.string(),
  state: z.enum(["COMPLETED", "PROTECTED", "MISSED", "PENDING", "FUTURE"]),
  earnedXp: z.number(),
  requiredXp: z.number(),
  goalCompleted: z.boolean(),
  perfectDay: z.boolean(),
  missionCount: z.number(),
  completedMissionCount: z.number(),
});

/** The response of `GET /missions/today`. */
export const dailyMissionsResponseSchema = z.object({
  date: z.string(),
  missions: z.array(dailyMissionSchema),
  progress: dailyProgressSchema,
  streak: streakSummarySchema,
  settled: z.boolean(),
  updatedAt: z.string(),
});

/** The response of `GET /missions/calendar`. */
export const streakCalendarResponseSchema = z.object({
  from: z.string(),
  to: z.string(),
  days: z.array(streakDaySchema),
  streak: streakSummarySchema,
});

/** The response of `GET /missions/streak`. */
export const streakDetailResponseSchema = streakSummarySchema;

/** The response of `POST /missions/:id/complete`. */
export const completeMissionResponseSchema = z.object({
  mission: dailyMissionSchema,
  progress: dailyProgressSchema,
  streak: streakSummarySchema,
});
