import type {
  MissionDifficulty,
  MissionKind,
  MissionSource,
  MissionStatus,
  MissionType,
  MissionUnit,
} from "@aivo/types";

import type {
  DailyMissionRow,
  DailyProgressRow,
  MissionRepository,
  SaveDailyProgressInput,
  SaveMissionInput,
  SaveUserStreakInput,
  UserStreakRow,
} from "../types";

type D1Result<T> = { results?: T[] } | undefined;

function firstRow<T>(result: D1Result<T>): T | null {
  return result?.results?.[0] ?? null;
}

/**
 * Map a row of the mission table onto the row of the domain.
 */
function mapMission(row: Record<string, unknown>): DailyMissionRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    date: String(row["date"]),
    kind: String(row["kind"]) as MissionKind,
    type: String(row["type"]) as MissionType,
    target: Number(row["target"]),
    currentValue: Number(row["current_value"]),
    unit: String(row["unit"]) as MissionUnit,
    difficulty: String(row["difficulty"]) as MissionDifficulty,
    xpReward: Number(row["xp_reward"]),
    status: String(row["status"]) as MissionStatus,
    source: String(row["source"]) as MissionSource,
    manual: Number(row["manual"] ?? 0) === 1,
    createdAt: String(row["created_at"]),
    completedAt: (row["completed_at"] as string | null) ?? null,
  };
}

/**
 * Map a row of the progress table onto the row of the domain.
 */
function mapProgress(row: Record<string, unknown>): DailyProgressRow {
  return {
    userId: String(row["user_id"]),
    date: String(row["date"]),
    earnedXp: Number(row["earned_xp"]),
    requiredXp: Number(row["required_xp"]),
    totalAvailableXp: Number(row["total_available_xp"]),
    goalCompleted: Number(row["goal_completed"] ?? 0) === 1,
    perfectDay: Number(row["perfect_day"] ?? 0) === 1,
    protected: Number(row["protected"] ?? 0) === 1,
    completedMissionCount: Number(row["completed_mission_count"]),
    totalMissionCount: Number(row["total_mission_count"]),
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

/**
 * Map a row of the streak table onto the row of the domain.
 */
function mapStreak(row: Record<string, unknown>): UserStreakRow {
  return {
    userId: String(row["user_id"]),
    currentStreak: Number(row["current_streak"]),
    longestStreak: Number(row["longest_streak"]),
    lastSuccessfulDate: (row["last_successful_date"] as string | null) ?? null,
    streakFreezeCount: Number(row["streak_freeze_count"]),
    totalSuccessfulDays: Number(row["total_successful_days"]),
    totalPerfectDays: Number(row["total_perfect_days"]),
    lifetimeXp: Number(row["lifetime_xp"]),
    lastEvaluatedDate: (row["last_evaluated_date"] as string | null) ?? null,
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

/**
 * Create the D1 backed mission repository.
 *
 * All statements use bound parameters; no user input is ever interpolated
 * into SQL.
 */
export function createD1MissionRepository(db: D1Database): MissionRepository {
  return {
    async listMissions(userId: string, date: string) {
      const result = await db
        .prepare(
          `SELECT id, user_id, date, kind, type, target, current_value, unit,
                  difficulty, xp_reward, status, source, manual, created_at, completed_at
           FROM daily_mission
           WHERE user_id = ?1 AND date = ?2
           ORDER BY rowid ASC`,
        )
        .bind(userId, date)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapMission);
    },

    async listMissionsBetween(userId: string, from: string, to: string) {
      const result = await db
        .prepare(
          `SELECT id, user_id, date, kind, type, target, current_value, unit,
                  difficulty, xp_reward, status, source, manual, created_at, completed_at
           FROM daily_mission
           WHERE user_id = ?1 AND date >= ?2 AND date <= ?3
           ORDER BY date ASC, rowid ASC`,
        )
        .bind(userId, from, to)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapMission);
    },

    async findMission(userId: string, missionId: string) {
      const result = await db
        .prepare(
          `SELECT id, user_id, date, kind, type, target, current_value, unit,
                  difficulty, xp_reward, status, source, manual, created_at, completed_at
           FROM daily_mission
           WHERE user_id = ?1 AND id = ?2`,
        )
        .bind(userId, missionId)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapMission(row) : null;
    },

    async saveMissions(input: SaveMissionInput[]) {
      if (input.length === 0) {
        return;
      }

      const statements = input.map((mission) =>
        db
          .prepare(
            `INSERT INTO daily_mission
               (id, user_id, date, kind, type, target, current_value, unit,
                difficulty, xp_reward, status, source, manual, created_at, completed_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)
             ON CONFLICT (id) DO UPDATE SET
               target = ?6,
               current_value = ?7,
               status = ?11,
               completed_at = ?15`,
          )
          .bind(
            mission.id,
            mission.userId,
            mission.date,
            mission.kind,
            mission.type,
            mission.target,
            mission.currentValue,
            mission.unit,
            mission.difficulty,
            mission.xpReward,
            mission.status,
            mission.source,
            mission.manual ? 1 : 0,
            mission.now,
            mission.completedAt,
          ),
      );

      await db.batch(statements);
    },

    async updateMission(input: SaveMissionInput) {
      await db
        .prepare(
          `UPDATE daily_mission
           SET current_value = ?3, status = ?4, completed_at = ?5
           WHERE user_id = ?1 AND id = ?2`,
        )
        .bind(
          input.userId,
          input.id,
          input.currentValue,
          input.status,
          input.completedAt,
        )
        .run();

      const stored = await this.findMission(input.userId, input.id);

      if (!stored) {
        throw new Error("The mission could not be read after updating it.");
      }

      return stored;
    },

    async findProgress(userId: string, date: string) {
      const result = await db
        .prepare(
          `SELECT user_id, date, earned_xp, required_xp, total_available_xp,
                  goal_completed, perfect_day, protected, completed_mission_count,
                  total_mission_count, created_at, updated_at
           FROM daily_progress
           WHERE user_id = ?1 AND date = ?2`,
        )
        .bind(userId, date)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapProgress(row) : null;
    },

    async listProgressBetween(userId: string, from: string, to: string) {
      const result = await db
        .prepare(
          `SELECT user_id, date, earned_xp, required_xp, total_available_xp,
                  goal_completed, perfect_day, protected, completed_mission_count,
                  total_mission_count, created_at, updated_at
           FROM daily_progress
           WHERE user_id = ?1 AND date >= ?2 AND date <= ?3
           ORDER BY date ASC`,
        )
        .bind(userId, from, to)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapProgress);
    },

    async saveProgress(input: SaveDailyProgressInput) {
      await db
        .prepare(
          `INSERT INTO daily_progress
             (user_id, date, earned_xp, required_xp, total_available_xp,
              goal_completed, perfect_day, protected, completed_mission_count,
              total_mission_count, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?11)
           ON CONFLICT (user_id, date) DO UPDATE SET
             earned_xp = ?3,
             required_xp = ?4,
             total_available_xp = ?5,
             goal_completed = ?6,
             perfect_day = ?7,
             protected = ?8,
             completed_mission_count = ?9,
             total_mission_count = ?10,
             updated_at = ?11`,
        )
        .bind(
          input.userId,
          input.date,
          input.earnedXp,
          input.requiredXp,
          input.totalAvailableXp,
          input.goalCompleted ? 1 : 0,
          input.perfectDay ? 1 : 0,
          input.protected ? 1 : 0,
          input.completedMissionCount,
          input.totalMissionCount,
          input.now,
        )
        .run();

      const stored = await this.findProgress(input.userId, input.date);

      if (!stored) {
        throw new Error(
          "The progress of the day could not be read after saving it.",
        );
      }

      return stored;
    },

    async findStreak(userId: string) {
      const result = await db
        .prepare(
          `SELECT user_id, current_streak, longest_streak, last_successful_date,
                  streak_freeze_count, total_successful_days, total_perfect_days,
                  lifetime_xp, last_evaluated_date, created_at, updated_at
           FROM user_streak
           WHERE user_id = ?1`,
        )
        .bind(userId)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapStreak(row) : null;
    },

    async saveStreak(input: SaveUserStreakInput) {
      await db
        .prepare(
          `INSERT INTO user_streak
             (user_id, current_streak, longest_streak, last_successful_date,
              streak_freeze_count, total_successful_days, total_perfect_days,
              lifetime_xp, last_evaluated_date, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?10)
           ON CONFLICT (user_id) DO UPDATE SET
             current_streak = ?2,
             longest_streak = ?3,
             last_successful_date = ?4,
             streak_freeze_count = ?5,
             total_successful_days = ?6,
             total_perfect_days = ?7,
             lifetime_xp = ?8,
             last_evaluated_date = ?9,
             updated_at = ?10`,
        )
        .bind(
          input.userId,
          input.currentStreak,
          input.longestStreak,
          input.lastSuccessfulDate,
          input.streakFreezeCount,
          input.totalSuccessfulDays,
          input.totalPerfectDays,
          input.lifetimeXp,
          input.lastEvaluatedDate,
          input.now,
        )
        .run();

      const stored = await this.findStreak(input.userId);

      if (!stored) {
        throw new Error("The streak could not be read after saving it.");
      }

      return stored;
    },
  };
}
