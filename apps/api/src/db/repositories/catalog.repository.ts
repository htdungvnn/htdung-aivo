import type { ProgramDay, ProgramFocus, PriceSource } from "@aivo/types";

import type {
  CatalogRepository,
  MealImageRow,
  PriceObservationRow,
  ProgramTemplateRow,
} from "../types";

type D1Result<T> = { results?: T[] } | undefined;

function firstRow<T>(result: D1Result<T>): T | null {
  return result?.results?.[0] ?? null;
}

/**
 * Parse a JSON column.
 *
 * A malformed column never breaks the whole read: the caller receives the
 * fallback, so one broken row never costs the product its catalog.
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
 * Map a row of the table of the observations onto the row of the domain.
 */
function mapPrice(row: Record<string, unknown>): PriceObservationRow {
  return {
    id: String(row["id"]),
    foodId: String(row["food_id"]),
    priceVnd: Number(row["price_vnd"]),
    observedAt: String(row["observed_at"]),
    source: String(row["source"]) as PriceSource,
    createdAt: String(row["created_at"]),
  };
}

/**
 * Map a row of the table of the templates onto the row of the domain.
 */
function mapTemplate(row: Record<string, unknown>): ProgramTemplateRow {
  return {
    id: String(row["id"]),
    focus: String(row["focus"]) as ProgramFocus,
    daysPerWeek: Number(row["days_per_week"]),
    days: parseJson<ProgramDay[]>(row["days"], []),
    version: String(row["version"]),
    createdAt: String(row["created_at"]),
  };
}

/**
 * Map a row of the table of the images of the dishes onto the row of the
 * domain.
 */
function mapMealImage(row: Record<string, unknown>): MealImageRow {
  return {
    mealId: String(row["meal_id"]),
    objectKey: String(row["object_key"]),
    publicUrl: String(row["public_url"]),
    mediaType: String(row["media_type"]),
    width: row["width"] === null ? null : Number(row["width"]),
    height: row["height"] === null ? null : Number(row["height"]),
    createdAt: String(row["created_at"]),
  };
}

const PRICE_COLUMNS = `id, food_id, price_vnd, observed_at, source, created_at`;

const MEAL_IMAGE_COLUMNS = `meal_id, object_key, public_url, media_type, width, height, created_at`;

const TEMPLATE_COLUMNS = `id, focus, days_per_week, days, version, created_at`;

/**
 * The D1 repository of the common data of the product.
 *
 * The observations and the templates are read-only for the product in this
 * round: they are seeded by the migration and read by the engine. Every
 * statement uses bound parameters, so a value the user controls can never be
 * interpreted as SQL.
 */
export function createD1CatalogRepository(db: D1Database): CatalogRepository {
  return {
    async listPriceObservations(foodId: string) {
      const result = await db
        .prepare(
          `SELECT ${PRICE_COLUMNS}
           FROM "nutrition_price_observation"
           WHERE "food_id" = ?
           ORDER BY "observed_at" DESC`,
        )
        .bind(foodId)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapPrice);
    },

    async listPriceObservationsFor(foodIds: string[]) {
      if (foodIds.length === 0) {
        return [];
      }

      const placeholders = foodIds.map((_, index) => `?${index + 1}`).join(", ");

      const result = await db
        .prepare(
          `SELECT ${PRICE_COLUMNS}
           FROM "nutrition_price_observation"
           WHERE "food_id" IN (${placeholders})
           ORDER BY "observed_at" DESC`,
        )
        .bind(...foodIds)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapPrice);
    },

    async listMealImages(mealIds: string[]) {
      if (mealIds.length === 0) {
        return [];
      }

      const placeholders = mealIds.map((_, index) => `?${index + 1}`).join(", ");

      const result = await db
        .prepare(
          `SELECT ${MEAL_IMAGE_COLUMNS}
           FROM "catalog_meal_image"
           WHERE "meal_id" IN (${placeholders})`,
        )
        .bind(...mealIds)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapMealImage);
    },

    async listProgramTemplates() {
      const result = await db
        .prepare(
          `SELECT ${TEMPLATE_COLUMNS}
           FROM "catalog_program_template"
           ORDER BY "focus" ASC, "days_per_week" ASC`,
        )
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapTemplate);
    },

    async findProgramTemplate(id: string) {
      const row = firstRow(
        await db
          .prepare(
            `SELECT ${TEMPLATE_COLUMNS}
             FROM "catalog_program_template"
             WHERE "id" = ?1`,
          )
          .bind(id)
          .all<Record<string, unknown>>(),
      );

      return row ? mapTemplate(row) : null;
    },
  };
}
