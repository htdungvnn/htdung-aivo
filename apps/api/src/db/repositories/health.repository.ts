import type {
  BodyState,
  HealthSnapshotLoad,
  HealthSnapshotNutritionTarget,
  HealthSnapshotRecovery,
} from "@aivo/types";

import type {
  HealthRepository,
  HealthSnapshotRow,
} from "../types";

import { firstRow, parseJson, rowsOf } from "./shared";

/**
 * Map a row of the snapshot table onto the row of the domain.
 */
function mapSnapshot(row: Record<string, unknown>): HealthSnapshotRow {
  const nutritionTarget = parseJson<HealthSnapshotNutritionTarget | null>(
    row["nutrition_target"],
    null,
  );

  const bodyState = parseJson<BodyState | null>(row["body_state"], null);

  const load = parseJson<HealthSnapshotLoad | null>(row["load"], null);

  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    date: String(row["date"]),
    timezone: String(row["timezone"]),
    nutritionTarget,
    bodyState,
    recovery:
      row["recovery"] === null || row["recovery"] === undefined
        ? null
        : (String(row["recovery"]) as HealthSnapshotRecovery),
    load,
    dailySteps:
      row["daily_steps"] === null || row["daily_steps"] === undefined
        ? null
        : Number(row["daily_steps"]),
    missingInputs: parseJson<string[]>(row["missing_inputs"], []),
    computedAt: String(row["computed_at"]),
  };
}

const SNAPSHOT_COLUMNS = `id, user_id, date, timezone, nutrition_target,
  body_state, recovery, load, daily_steps, missing_inputs, computed_at`;

/**
 * The D1 repository of the materialized health state.
 *
 * Every statement uses bound parameters, so a value the user controls can
 * never be interpreted as SQL. Every read is scoped to the owner of the
 * record, so a user can never reach the state of somebody else.
 */
export function createD1HealthRepository(db: D1Database): HealthRepository {
  return {
    async findLatestSnapshot(userId: string) {
      const row = firstRow(
        await db
          .prepare(
            `SELECT ${SNAPSHOT_COLUMNS}
             FROM "user_health_snapshot"
             WHERE "user_id" = ?
             ORDER BY "computed_at" DESC
             LIMIT 1`,
          )
          .bind(userId)
          .all<Record<string, unknown>>(),
      );

      return row ? mapSnapshot(row) : null;
    },

    async findLastSnapshotBetween(userId: string, from: string, to: string) {
      const row = firstRow(
        await db
          .prepare(
            `SELECT ${SNAPSHOT_COLUMNS}
             FROM "user_health_snapshot"
             WHERE "user_id" = ? AND "date" >= ? AND "date" <= ?
             ORDER BY "computed_at" DESC
             LIMIT 1`,
          )
          .bind(userId, from, to)
          .all<Record<string, unknown>>(),
      );

      return row ? mapSnapshot(row) : null;
    },

    async saveSnapshot(input) {
      await db
        .prepare(
          `INSERT INTO "user_health_snapshot"
             ("id", "user_id", "date", "timezone", "nutrition_target",
              "body_state", "recovery", "load", "daily_steps",
              "missing_inputs", "computed_at")
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`,
        )
        .bind(
          input.id,
          input.userId,
          input.date,
          input.timezone,
          JSON.stringify(input.nutritionTarget),
          JSON.stringify(input.bodyState),
          input.recovery,
          JSON.stringify(input.load),
          input.dailySteps,
          JSON.stringify(input.missingInputs),
          input.computedAt,
        )
        .run();

      const stored = firstRow(
        await db
          .prepare(
            `SELECT ${SNAPSHOT_COLUMNS}
             FROM "user_health_snapshot"
             WHERE "id" = ?1`,
          )
          .bind(input.id)
          .all<Record<string, unknown>>(),
      );

      if (!stored) {
        throw new Error("The health snapshot could not be read after saving it.");
      }

      return mapSnapshot(stored);
    },
  };
}
