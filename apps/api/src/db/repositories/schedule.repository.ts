import type {
  ScheduleItemSource,
  ScheduleItemStatus,
  ScheduleItemType,
  SchedulePriority,
  ScheduleReason,
} from "@aivo/types";

import type {
  SaveScheduleItemInput,
  SaveSchedulePreferenceInput,
  ScheduleItemRow,
  SchedulePreferenceRow,
  ScheduleRepository,
} from "../types";

type D1Result<T> = { results?: T[] } | undefined;

function firstRow<T>(result: D1Result<T>): T | null {
  return result?.results?.[0] ?? null;
}

/**
 * Parse a JSON column of the database.
 *
 * A malformed document is treated as a missing one: the domain then falls
 * back to its defaults instead of failing the whole request.
 */
function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || value.trim().length === 0) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

/**
 * Map a row of the schedule table onto the row of the domain.
 */
function mapItem(row: Record<string, unknown>): ScheduleItemRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    date: String(row["date"]),
    type: String(row["type"]) as ScheduleItemType,
    titleKey: (row["title_key"] as string | null) ?? null,
    title: String(row["title"]),
    description: (row["description"] as string | null) ?? null,
    startTime: String(row["start_time"]),
    endTime: String(row["end_time"]),
    durationMinutes: Number(row["duration_minutes"]),
    priority: String(row["priority"]) as SchedulePriority,
    status: String(row["status"]) as ScheduleItemStatus,
    source: String(row["source"]) as ScheduleItemSource,
    relatedEntityId: (row["related_entity_id"] as string | null) ?? null,
    isLocked: Number(row["is_locked"] ?? 0) === 1,
    reason: (row["reason"] as ScheduleReason | null) ?? null,
    explanation: (row["explanation"] as string | null) ?? null,
    metadata: parseJson<Record<string, unknown> | null>(
      row["metadata"],
      null,
    ),
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

/**
 * Map a row of the preference table onto the row of the domain.
 */
function mapPreferences(
  row: Record<string, unknown>,
): SchedulePreferenceRow {
  return {
    userId: String(row["user_id"]),
    availability: parseJson(row["availability"], []),
    preferredWorkoutTime: String(
      row["preferred_workout_time"],
    ) as SchedulePreferenceRow["preferredWorkoutTime"],
    workoutDurationMinutes: Number(row["workout_duration_minutes"]),
    workoutsPerWeek: Number(row["workouts_per_week"]),
    preferredRestDay:
      row["preferred_rest_day"] === null ||
      row["preferred_rest_day"] === undefined
        ? null
        : Number(row["preferred_rest_day"]),
    wakeUpTime: String(row["wake_up_time"]),
    sleepTime: String(row["sleep_time"]),
    mealTimes: parseJson(row["meal_times"], {
      breakfast: "07:00",
      lunch: "12:00",
      dinner: "19:00",
    }),
    timezone: String(row["timezone"]),
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

/**
 * Create the D1 backed schedule repository.
 *
 * All statements use bound parameters; no user input is ever interpolated
 * into SQL.
 */
export function createD1ScheduleRepository(db: D1Database): ScheduleRepository {
  return {
    async listItems(userId: string, date: string) {
      const result = await db
        .prepare(
          `SELECT id, user_id, date, type, title_key, title, description,
                  start_time, end_time, duration_minutes, priority, status, source,
                  related_entity_id, is_locked, reason, explanation, metadata,
                  created_at, updated_at
           FROM schedule_item
           WHERE user_id = ?1 AND date = ?2
           ORDER BY start_time ASC, id ASC`,
        )
        .bind(userId, date)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapItem);
    },

    async listItemsBetween(userId: string, from: string, to: string) {
      const result = await db
        .prepare(
          `SELECT id, user_id, date, type, title_key, title, description,
                  start_time, end_time, duration_minutes, priority, status, source,
                  related_entity_id, is_locked, reason, explanation, metadata,
                  created_at, updated_at
           FROM schedule_item
           WHERE user_id = ?1 AND date >= ?2 AND date <= ?3
           ORDER BY date ASC, start_time ASC, id ASC`,
        )
        .bind(userId, from, to)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapItem);
    },

    async findItem(userId: string, itemId: string) {
      const result = await db
        .prepare(
          `SELECT id, user_id, date, type, title_key, title, description,
                  start_time, end_time, duration_minutes, priority, status, source,
                  related_entity_id, is_locked, reason, explanation, metadata,
                  created_at, updated_at
           FROM schedule_item
           WHERE user_id = ?1 AND id = ?2`,
        )
        .bind(userId, itemId)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapItem(row) : null;
    },

    async saveItems(input: SaveScheduleItemInput[]) {
      if (input.length === 0) {
        return;
      }

      const statements = input.map((item) =>
        db
          .prepare(
            `INSERT INTO schedule_item
               (id, user_id, date, type, title_key, title, description,
                start_time, end_time, duration_minutes, priority, status, source,
                related_entity_id, is_locked, reason, explanation, metadata,
                created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21)
             ON CONFLICT (id) DO UPDATE SET
               title = ?6,
               description = ?7,
               start_time = ?8,
               end_time = ?9,
               duration_minutes = ?10,
               priority = ?11,
               status = ?12,
               related_entity_id = ?14,
               is_locked = ?15,
               reason = ?16,
               explanation = ?17,
               metadata = ?18,
               updated_at = ?21`,
          )
          .bind(
            item.id,
            item.userId,
            item.date,
            item.type,
            item.titleKey,
            item.title,
            item.description,
            item.startTime,
            item.endTime,
            item.durationMinutes,
            item.priority,
            item.status,
            item.source,
            item.relatedEntityId,
            item.isLocked ? 1 : 0,
            item.reason,
            item.explanation,
            item.metadata === null ? null : JSON.stringify(item.metadata),
            item.now,
            item.now,
          ),
      );

      await db.batch(statements);
    },

    async updateItem(input: SaveScheduleItemInput) {
      await db
        .prepare(
          `UPDATE schedule_item
           SET date = ?3,
               title = ?4,
               description = ?5,
               start_time = ?6,
               end_time = ?7,
               duration_minutes = ?8,
               priority = ?9,
               status = ?10,
               is_locked = ?11,
               reason = ?12,
               explanation = ?13,
               metadata = ?14,
               updated_at = ?15
           WHERE user_id = ?1 AND id = ?2`,
        )
        .bind(
          input.userId,
          input.id,
          input.date,
          input.title,
          input.description,
          input.startTime,
          input.endTime,
          input.durationMinutes,
          input.priority,
          input.status,
          input.isLocked ? 1 : 0,
          input.reason,
          input.explanation,
          input.metadata === null ? null : JSON.stringify(input.metadata),
          input.now,
        )
        .run();

      const stored = await this.findItem(input.userId, input.id);

      if (!stored) {
        throw new Error(
          "The activity of the schedule could not be read after updating it.",
        );
      }

      return stored;
    },

    async findPreferences(userId: string) {
      const result = await db
        .prepare(
          `SELECT user_id, availability, preferred_workout_time,
                  workout_duration_minutes, workouts_per_week, preferred_rest_day,
                  wake_up_time, sleep_time, meal_times, timezone, created_at, updated_at
           FROM schedule_preference
           WHERE user_id = ?1`,
        )
        .bind(userId)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapPreferences(row) : null;
    },

    async savePreferences(input: SaveSchedulePreferenceInput) {
      await db
        .prepare(
          `INSERT INTO schedule_preference
             (user_id, availability, preferred_workout_time, workout_duration_minutes,
              workouts_per_week, preferred_rest_day, wake_up_time, sleep_time,
              meal_times, timezone, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?11)
           ON CONFLICT (user_id) DO UPDATE SET
             availability = ?2,
             preferred_workout_time = ?3,
             workout_duration_minutes = ?4,
             workouts_per_week = ?5,
             preferred_rest_day = ?6,
             wake_up_time = ?7,
             sleep_time = ?8,
             meal_times = ?9,
             timezone = ?10,
             updated_at = ?11`,
        )
        .bind(
          input.userId,
          JSON.stringify(input.availability),
          input.preferredWorkoutTime,
          input.workoutDurationMinutes,
          input.workoutsPerWeek,
          input.preferredRestDay,
          input.wakeUpTime,
          input.sleepTime,
          JSON.stringify(input.mealTimes),
          input.timezone,
          input.now,
        )
        .run();

      const stored = await this.findPreferences(input.userId);

      if (!stored) {
        throw new Error(
          "The preferences of the schedule could not be read after saving them.",
        );
      }

      return stored;
    },
  };
}
