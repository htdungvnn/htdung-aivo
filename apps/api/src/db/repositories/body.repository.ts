import type {
  BodyRepository,
  BodyWeightMeasurementRow,
  CreateBodyWeightMeasurementInput,
} from "../types";

type D1Result<T> = { results?: T[] } | undefined;

function firstRow<T>(result: D1Result<T>): T | null {
  return result?.results?.[0] ?? null;
}

function mapMeasurement(
  row: Record<string, unknown>,
): BodyWeightMeasurementRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    weightKg: Number(row["weight_kg"]),
    bodyFatPercent:
      row["body_fat_percent"] === null ||
      row["body_fat_percent"] === undefined
        ? null
        : Number(row["body_fat_percent"]),
    waistCm:
      row["waist_cm"] === null || row["waist_cm"] === undefined
        ? null
        : Number(row["waist_cm"]),
    measuredAt: String(row["measured_at"]),
    createdAt: String(row["created_at"]),
  };
}

/**
 * The D1 repository of the body domain.
 *
 * Every statement uses bound parameters, so a value the user controls can
 * never be interpreted as SQL. Every read is scoped to the owner of the
 * record, so a user can never reach the measurements of somebody else.
 */
export function createD1BodyRepository(db: D1Database): BodyRepository {
  return {
    async createMeasurement(
      input: CreateBodyWeightMeasurementInput,
    ): Promise<BodyWeightMeasurementRow> {
      await db
        .prepare(
          `INSERT INTO "body_weight_measurement" (
             "id", "user_id", "weight_kg", "body_fat_percent", "waist_cm",
             "measured_at", "created_at"
           ) VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT ("user_id", "measured_at") DO UPDATE SET
             "weight_kg" = excluded."weight_kg",
             "body_fat_percent" = excluded."body_fat_percent",
             "waist_cm" = excluded."waist_cm"`,
        )
        .bind(
          input.id,
          input.userId,
          input.weightKg,
          input.bodyFatPercent,
          input.waistCm,
          input.measuredAt,
          input.now,
        )
        .run();

      const stored = await this.findMeasurementByMoment(
        input.userId,
        input.measuredAt,
      );

      if (!stored) {
        throw new Error("The measurement could not be read back.");
      }

      return stored;
    },

    async findMeasurementByMoment(
      userId: string,
      measuredAt: string,
    ): Promise<BodyWeightMeasurementRow | null> {
      const row = firstRow(
        await db
          .prepare(
            `SELECT * FROM "body_weight_measurement"
             WHERE "user_id" = ? AND "measured_at" = ?`,
          )
          .bind(userId, measuredAt)
          .all<Record<string, unknown>>(),
      );

      return row ? mapMeasurement(row) : null;
    },

    async listMeasurements(
      userId: string,
      from: string | null,
      to: string | null,
      limit: number | null,
    ): Promise<BodyWeightMeasurementRow[]> {
      const conditions = [`"user_id" = ?`];
      const bindings: string[] = [userId];

      if (from) {
        conditions.push(`"measured_at" >= ?`);
        bindings.push(from);
      }

      if (to) {
        conditions.push(`"measured_at" <= ?`);
        bindings.push(to);
      }

      // The limit is validated as a number before it reaches the statement,
      // and it is the only value that is interpolated. Every value the user
      // controls is bound.
      const limitClause = limit === null ? "" : ` LIMIT ${Math.floor(limit)}`;

      const result = await db
        .prepare(
          `SELECT * FROM "body_weight_measurement"
           WHERE ${conditions.join(" AND ")}
           ORDER BY "measured_at" ASC${limitClause}`,
        )
        .bind(...bindings)
        .all<Record<string, unknown>>();

      return (result.results ?? []).map(mapMeasurement);
    },

    async findOldestMeasurement(
      userId: string,
    ): Promise<BodyWeightMeasurementRow | null> {
      const row = firstRow(
        await db
          .prepare(
            `SELECT * FROM "body_weight_measurement"
             WHERE "user_id" = ? ORDER BY "measured_at" ASC LIMIT 1`,
          )
          .bind(userId)
          .all<Record<string, unknown>>(),
      );

      return row ? mapMeasurement(row) : null;
    },

    async findLatestMeasurement(
      userId: string,
    ): Promise<BodyWeightMeasurementRow | null> {
      const row = firstRow(
        await db
          .prepare(
            `SELECT * FROM "body_weight_measurement"
             WHERE "user_id" = ? ORDER BY "measured_at" DESC LIMIT 1`,
          )
          .bind(userId)
          .all<Record<string, unknown>>(),
      );

      return row ? mapMeasurement(row) : null;
    },
  };
}
