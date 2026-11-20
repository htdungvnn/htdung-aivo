import type {
  WeeklyActivitySummary,
  WeeklyBodySummary,
  WeeklyGoalSummary,
  WeeklyMetric,
  WeeklyMissionSummary,
  WeeklyNutritionSummary,
  WeeklyRecoverySummary,
  WeeklyReportContent,
  WeeklyReportDepth,
  WeeklyReportEmailStatus,
  WeeklyReportStatus,
  WeeklyScore,
  WeeklyWorkoutSummary,
} from "@aivo/types";

import type {
  SaveWeeklyReportInput,
  SaveWeeklyReportPreferenceInput,
  WeeklyReportPreferenceRow,
  WeeklyReportRepository,
  WeeklyReportRow,
} from "../types";

type D1Result<T> = { results?: T[] } | undefined;

function firstRow<T>(result: D1Result<T>): T | null {
  return result?.results?.[0] ?? null;
}

/**
 * Parse a JSON column.
 *
 * A malformed column never breaks the whole report: the caller receives the
 * fallback, so the user still sees the parts that are intact.
 */
function parseJson<T>(value: unknown, fallback: T): T {
  try {
    const parsed = JSON.parse(String(value ?? "")) as unknown;

    if (parsed !== null && parsed !== undefined) {
      return parsed as T;
    }
  } catch {
    // The column is not valid JSON: the fallback is used.
  }

  return fallback;
}

/**
 * Map a row of the weekly report table onto the row of the domain.
 */
function mapReport(row: Record<string, unknown>): WeeklyReportRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    periodStart: String(row["period_start"]),
    periodEnd: String(row["period_end"]),
    timezone: String(row["timezone"]),
    depth: (row["depth"] as WeeklyReportDepth | undefined) ?? "FULL",
    status: String(row["status"]) as WeeklyReportStatus,
    emailStatus: String(row["email_status"]) as WeeklyReportEmailStatus,
    isFirstReport: Number(row["is_first_report"] ?? 0) === 1,
    overview: parseJson<WeeklyMetric[]>(row["overview"], []),
    goal: parseJson<WeeklyGoalSummary>(row["goal"], {} as WeeklyGoalSummary),
    workout: parseJson<WeeklyWorkoutSummary>(
      row["workout"],
      {} as WeeklyWorkoutSummary,
    ),
    nutrition: parseJson<WeeklyNutritionSummary>(
      row["nutrition"],
      {} as WeeklyNutritionSummary,
    ),
    activity: parseJson<WeeklyActivitySummary>(
      row["activity"],
      {} as WeeklyActivitySummary,
    ),
    recovery: parseJson<WeeklyRecoverySummary>(
      row["recovery"],
      {} as WeeklyRecoverySummary,
    ),
    missions: parseJson<WeeklyMissionSummary>(
      row["missions"],
      {} as WeeklyMissionSummary,
    ),
    body: parseJson<WeeklyBodySummary>(row["body"], {} as WeeklyBodySummary),
    trends: parseJson<WeeklyMetric[]>(row["trends"], []),
    content: parseJson<WeeklyReportContent>(
      row["content"],
      {} as WeeklyReportContent,
    ),
    score: parseJson<WeeklyScore>(row["score"], {} as WeeklyScore),
    generatedAt: (row["generated_at"] as string | null) ?? null,
    aiGeneratedAt: (row["ai_generated_at"] as string | null) ?? null,
    emailedAt: (row["emailed_at"] as string | null) ?? null,
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

/**
 * Map a row of the preferences table onto the row of the domain.
 */
function mapPreferences(row: Record<string, unknown>): WeeklyReportPreferenceRow {
  return {
    userId: String(row["user_id"]),
    enabled: Number(row["enabled"] ?? 0) === 1,
    deliveryDay: Number(row["delivery_day"]),
    deliveryHour: Number(row["delivery_hour"]),
    timezone: String(row["timezone"]),
    detailLevel: String(row["detail_level"]) as WeeklyReportPreferenceRow["detailLevel"],
    emailEnabled: Number(row["email_enabled"] ?? 0) === 1,
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

const REPORT_COLUMNS = `id, user_id, period_start, period_end, timezone, depth,
  status, email_status, is_first_report, overview, goal, workout, nutrition,
  activity, recovery, missions, body, trends, content, score, generated_at,
  ai_generated_at, emailed_at, created_at, updated_at`;

/**
 * Create the D1 backed weekly report repository.
 *
 * All statements use bound parameters; no user input is ever interpolated
 * into SQL.
 */
export function createD1WeeklyReportRepository(
  db: D1Database,
): WeeklyReportRepository {
  return {
    async listReports(userId: string, limit: number) {
      const result = await db
        .prepare(
          `SELECT ${REPORT_COLUMNS}
           FROM weekly_report
           WHERE user_id = ?1
           ORDER BY period_end DESC
           LIMIT ?2`,
        )
        .bind(userId, limit)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapReport);
    },

    async findReportByPeriod(
      userId: string,
      periodStart: string,
      periodEnd: string,
    ) {
      const result = await db
        .prepare(
          `SELECT ${REPORT_COLUMNS}
           FROM weekly_report
           WHERE user_id = ?1 AND period_start = ?2 AND period_end = ?3`,
        )
        .bind(userId, periodStart, periodEnd)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapReport(row) : null;
    },

    async findLatestReport(userId: string) {
      const result = await db
        .prepare(
          `SELECT ${REPORT_COLUMNS}
           FROM weekly_report
           WHERE user_id = ?1
           ORDER BY period_end DESC
           LIMIT 1`,
        )
        .bind(userId)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapReport(row) : null;
    },

    async findReport(userId: string, reportId: string) {
      const result = await db
        .prepare(
          `SELECT ${REPORT_COLUMNS}
           FROM weekly_report
           WHERE user_id = ?1 AND id = ?2`,
        )
        .bind(userId, reportId)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapReport(row) : null;
    },

    async saveReport(input: SaveWeeklyReportInput) {
      await db
        .prepare(
          `INSERT INTO weekly_report
             (id, user_id, period_start, period_end, timezone, depth, status,
              email_status, is_first_report, overview, goal, workout, nutrition,
              activity, recovery, missions, body, trends, content, score,
              generated_at, ai_generated_at, emailed_at, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14,
                   ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24, ?24)
           ON CONFLICT (user_id, period_start, period_end) DO UPDATE SET
             timezone = ?5,
             depth = ?6,
             status = ?7,
             email_status = ?8,
             is_first_report = ?9,
             overview = ?10,
             goal = ?11,
             workout = ?12,
             nutrition = ?13,
             activity = ?14,
             recovery = ?15,
             missions = ?16,
             body = ?17,
             trends = ?18,
             content = ?19,
             score = ?20,
             generated_at = ?21,
             ai_generated_at = ?22,
             emailed_at = ?23,
             updated_at = ?24`,
        )
        .bind(
          input.id,
          input.userId,
          input.periodStart,
          input.periodEnd,
          input.timezone,
          input.depth,
          input.status,
          input.emailStatus,
          input.isFirstReport ? 1 : 0,
          JSON.stringify(input.overview),
          JSON.stringify(input.goal),
          JSON.stringify(input.workout),
          JSON.stringify(input.nutrition),
          JSON.stringify(input.activity),
          JSON.stringify(input.recovery),
          JSON.stringify(input.missions),
          JSON.stringify(input.body),
          JSON.stringify(input.trends),
          JSON.stringify(input.content),
          JSON.stringify(input.score),
          input.generatedAt,
          input.aiGeneratedAt,
          input.emailedAt,
          input.now,
        )
        .run();

      const stored = await this.findReportByPeriod(
        input.userId,
        input.periodStart,
        input.periodEnd,
      );

      if (!stored) {
        throw new Error("The weekly report could not be read after saving it.");
      }

      return stored;
    },

    async updateEmailStatus(input) {
      await db
        .prepare(
          `UPDATE weekly_report
           SET email_status = ?3, emailed_at = ?4, updated_at = ?5
           WHERE user_id = ?1 AND id = ?2`,
        )
        .bind(
          input.userId,
          input.reportId,
          input.emailStatus,
          input.emailedAt,
          input.now,
        )
        .run();

      const stored = await this.findReport(input.userId, input.reportId);

      if (!stored) {
        throw new Error(
          "The weekly report could not be read after updating its delivery.",
        );
      }

      return stored;
    },

    async findPreferences(userId: string) {
      const result = await db
        .prepare(
          `SELECT user_id, enabled, delivery_day, delivery_hour, timezone,
                  detail_level, email_enabled, created_at, updated_at
           FROM weekly_report_preference
           WHERE user_id = ?1`,
        )
        .bind(userId)
        .all<Record<string, unknown>>();

      const row = firstRow(result);
      return row ? mapPreferences(row) : null;
    },

    async savePreferences(input: SaveWeeklyReportPreferenceInput) {
      await db
        .prepare(
          `INSERT INTO weekly_report_preference
             (user_id, enabled, delivery_day, delivery_hour, timezone,
              detail_level, email_enabled, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8)
           ON CONFLICT (user_id) DO UPDATE SET
             enabled = ?2,
             delivery_day = ?3,
             delivery_hour = ?4,
             timezone = ?5,
             detail_level = ?6,
             email_enabled = ?7,
             updated_at = ?8`,
        )
        .bind(
          input.userId,
          input.enabled ? 1 : 0,
          input.deliveryDay,
          input.deliveryHour,
          input.timezone,
          input.detailLevel,
          input.emailEnabled ? 1 : 0,
          input.now,
        )
        .run();

      const stored = await this.findPreferences(input.userId);

      if (!stored) {
        throw new Error(
          "The preferences of the weekly report could not be read after saving them.",
        );
      }

      return stored;
    },
  };
}
