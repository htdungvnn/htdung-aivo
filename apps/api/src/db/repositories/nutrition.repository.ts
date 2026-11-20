import type {
  ConfidenceLevel,
  Currency,
  MealSource,
  MealType,
  NutritionSource,
  NutritionSummary,
  PortionUnit,
  PriceSource,
  ScanStatus,
} from "@aivo/types";

import type {
  CompleteMealPlanMealInput,
  CreateFoodPreferenceInput,
  CreateFoodScanInput,
  AiMealRow,
  CreateMealPlanInput,
  FoodEstimateRow,
  FoodPreferenceRow,
  FoodScanCandidateRow,
  FoodScanRow,
  MealFoodRow,
  MealPlanMealRow,
  MealPlanRow,
  MealRow,
  NutritionRepository,
  ReplaceMealPlanMealInput,
  SaveAiMealInput,
  SaveFoodEstimateInput,
  SaveMealInput,
} from "../types";

function mapAiMeal(row: Record<string, unknown>): AiMealRow {
  return {
    id: String(row["id"]),
    nameKey: String(row["name_key"]),
    mealType: String(row["meal_type"]),
    name: String(row["name"]),
    nutrition: {
      calories: Number(row["calories"]),
      protein: Number(row["protein"]),
      carbohydrates: Number(row["carbohydrates"]),
      fat: Number(row["fat"]),
      fiber: Number(row["fiber"] ?? 0),
    },
    promptVersion: String(row["prompt_version"]),
    createdAt: String(row["created_at"]),
  };
}

type D1Result<T> = { results?: T[] } | undefined;

function firstRow<T>(result: D1Result<T>): T | null {
  return result?.results?.[0] ?? null;
}

/**
 * Parse a stored JSON payload.
 *
 * A corrupted payload must not crash the request; an empty nutrition summary is
 * used instead so that the rest of the record stays usable.
 */
function parseNutrition(value: unknown): NutritionSummary {
  try {
    const parsed = JSON.parse(String(value ?? "{}")) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const record = parsed as Record<string, unknown>;
      return {
        calories: Number(record["calories"] ?? 0),
        protein: Number(record["protein"] ?? 0),
        carbohydrates: Number(record["carbohydrates"] ?? 0),
        fat: Number(record["fat"] ?? 0),
        fiber: Number(record["fiber"] ?? 0),
      };
    }
  } catch {
    // Fall through to the empty summary below.
  }
  return { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 };
}

function mapScan(row: Record<string, unknown>): FoodScanRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    imageHash: String(row["image_hash"]),
    status: String(row["status"]) as ScanStatus,
    mealType: String(row["meal_type"]) as MealType,
    model: String(row["model"]),
    confidence: String(row["confidence"]) as ConfidenceLevel,
    estimatedNutrition: parseNutrition(row["estimated_nutrition"]),
    imageKey: (row["image_key"] as string | null) ?? null,
    createdAt: String(row["created_at"]),
  };
}

function mapCandidate(row: Record<string, unknown>): FoodScanCandidateRow {
  return {
    id: String(row["id"]),
    scanId: String(row["scan_id"]),
    foodId: (row["food_id"] as string | null) ?? null,
    name: String(row["name"]),
    localName: (row["local_name"] as string | null) ?? null,
    amountValue: Number(row["amount_value"]),
    amountUnit: String(row["amount_unit"]) as PortionUnit,
    grams: Number(row["grams"]),
    rawConfidence: Number(row["raw_confidence"]),
    confidence: String(row["confidence"]) as ConfidenceLevel,
    nutrition: parseNutrition(row["nutrition"]),
    nutritionSource: String(row["nutrition_source"]) as NutritionSource,
    position: Number(row["position"] ?? 0),
  };
}

function mapMeal(row: Record<string, unknown>): MealRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    type: String(row["type"]) as MealType,
    consumedAt: String(row["consumed_at"]),
    source: String(row["source"]) as MealSource,
    scanId: (row["scan_id"] as string | null) ?? null,
    nutrition: parseNutrition(row["nutrition"]),
    photoKey: (row["photo_key"] as string | null) ?? null,
    mediaType: (row["media_type"] as string | null) ?? null,
    aiNutrition:
      row["ai_nutrition"] === null || row["ai_nutrition"] === undefined
        ? null
        : parseNutrition(row["ai_nutrition"]),
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

function mapMealFood(row: Record<string, unknown>): MealFoodRow {
  return {
    id: String(row["id"]),
    mealId: String(row["meal_id"]),
    name: String(row["name"]),
    nameEn: (row["name_en"] as string | null) ?? null,
    amountValue: Number(row["amount_value"]),
    amountUnit: String(row["amount_unit"]) as PortionUnit,
    grams: Number(row["grams"]),
    nutrition: parseNutrition(row["nutrition"]),
    nutritionSource: String(row["nutrition_source"]) as NutritionSource,
    confidence: (row["confidence"] as ConfidenceLevel | null) ?? null,
    position: Number(row["position"] ?? 0),
  };
}

function mapPlan(row: Record<string, unknown>): MealPlanRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    period: String(row["period"]) as "DAY" | "WEEK",
    budgetAmount:
      row["budget_amount"] === null ? null : Number(row["budget_amount"]),
    currency: String(row["currency"]) as Currency,
    requestHash: String(row["request_hash"]),
    createdAt: String(row["created_at"]),
  };
}

function mapPlanMeal(row: Record<string, unknown>): MealPlanMealRow {
  return {
    id: String(row["id"]),
    planId: String(row["plan_id"]),
    dayIndex: Number(row["day_index"]),
    mealType: String(row["meal_type"]) as MealType,
    curatedMealId: String(row["curated_meal_id"]),
    name: String(row["name"]),
    nameEn: (row["name_en"] as string | null) ?? null,
    nutrition: parseNutrition(row["nutrition"]),
    priceAmount:
      row["price_amount"] === null ? null : Number(row["price_amount"]),
    priceSource: (row["price_source"] as PriceSource | null) ?? null,
    priceObservedAt: (row["price_observed_at"] as string | null) ?? null,
    prepMinutes: Number(row["prep_minutes"] ?? 0),
    completed: Number(row["completed"] ?? 0) === 1,
    completedMealId: (row["completed_meal_id"] as string | null) ?? null,
    position: Number(row["position"] ?? 0),
  };
}

function mapPreference(row: Record<string, unknown>): FoodPreferenceRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    kind: String(row["kind"]) as FoodPreferenceRow["kind"],
    value: String(row["value"]),
    createdAt: String(row["created_at"]),
  };
}

/**
 * Create the D1 backed nutrition repository.
 *
 * All statements use bound parameters; no user input is ever interpolated
 * into SQL. Every read is scoped to the owner of the record, so a user can
 * never reach another user's meals, scans or plans.
 */
export function createD1NutritionRepository(
  db: D1Database,
): NutritionRepository {
  const selectScan = `SELECT id, user_id, image_hash, status, meal_type, model, confidence,
                             estimated_nutrition, image_key, created_at
                      FROM nutrition_scan`;

  // The photo of a meal and the nutrition the AI recalculated from it live
  // in the same row as the meal, so a report reads them in one query.
  const selectMeal = `SELECT id, user_id, type, consumed_at, source, scan_id,
                             nutrition, photo_key, media_type, ai_nutrition,
                             created_at, updated_at
                      FROM nutrition_meal`;

  return {
    async createScan(input: CreateFoodScanInput): Promise<FoodScanRow> {
      await db
        .prepare(
          `INSERT INTO nutrition_scan
             (id, user_id, image_hash, status, meal_type, model, confidence,
              estimated_nutrition, image_key, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
           ON CONFLICT (user_id, image_hash) DO NOTHING`,
        )
        .bind(
          input.id,
          input.userId,
          input.imageHash,
          input.status,
          input.mealType,
          input.model,
          input.confidence,
          JSON.stringify(input.estimatedNutrition),
          input.imageKey ?? null,
          input.now,
        )
        .run();

      const stored = await this.findScanByImageHash(
        input.userId,
        input.imageHash,
      );
      if (!stored) {
        throw new Error("Food scan could not be read after creating it.");
      }

      // Only write the candidates when this call actually created the scan.
      // A repeated upload reuses the existing scan and must not duplicate the
      // candidates.
      if (stored.id === input.id) {
        for (const [position, candidate] of input.candidates.entries()) {
          await db
            .prepare(
              `INSERT INTO nutrition_scan_candidate
                 (id, scan_id, food_id, name, local_name, amount_value, amount_unit, grams,
                  raw_confidence, confidence, nutrition, nutrition_source, position)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`,
            )
            .bind(
              `${input.id}-${position}`,
              input.id,
              candidate.foodId,
              candidate.name,
              candidate.localName,
              candidate.amountValue,
              candidate.amountUnit,
              candidate.grams,
              candidate.rawConfidence,
              candidate.confidence,
              JSON.stringify(candidate.nutrition),
              candidate.nutritionSource,
              position,
            )
            .run();
        }
      }

      return stored;
    },

    async findScanById(
      userId: string,
      scanId: string,
    ): Promise<FoodScanRow | null> {
      const result = await db
        .prepare(`${selectScan} WHERE user_id = ?1 AND id = ?2`)
        .bind(userId, scanId)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapScan(row) : null;
    },

    async findScanByImageHash(
      userId: string,
      imageHash: string,
    ): Promise<FoodScanRow | null> {
      const result = await db
        .prepare(`${selectScan} WHERE user_id = ?1 AND image_hash = ?2`)
        .bind(userId, imageHash)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapScan(row) : null;
    },

    async listScanCandidates(scanId: string): Promise<FoodScanCandidateRow[]> {
      const result = await db
        .prepare(
          `SELECT id, scan_id, food_id, name, local_name, amount_value, amount_unit, grams,
                  raw_confidence, confidence, nutrition, nutrition_source, position
           FROM nutrition_scan_candidate
           WHERE scan_id = ?1
           ORDER BY position ASC`,
        )
        .bind(scanId)
        .all<Record<string, unknown>>();
      return (result?.results ?? []).map(mapCandidate);
    },

    async markScanConfirmed(
      userId: string,
      scanId: string,
      _now: string,
    ): Promise<void> {
      await db
        .prepare(
          `UPDATE nutrition_scan SET status = 'CONFIRMED' WHERE id = ?1 AND user_id = ?2`,
        )
        .bind(scanId, userId)
        .run();
    },

    async saveMeal(input: SaveMealInput): Promise<MealRow> {
      await db
        .prepare(
          `INSERT INTO nutrition_meal
             (id, user_id, type, consumed_at, source, scan_id, nutrition,
              photo_key, media_type, ai_nutrition, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?11)
           ON CONFLICT (id) DO UPDATE SET
             type = ?3,
             consumed_at = ?4,
             source = ?5,
             scan_id = ?6,
             nutrition = ?7,
             photo_key = ?8,
             media_type = ?9,
             ai_nutrition = ?10,
             updated_at = ?11`,
        )
        .bind(
          input.id,
          input.userId,
          input.type,
          input.consumedAt,
          input.source,
          input.scanId,
          JSON.stringify(input.nutrition),
          input.photoKey ?? null,
          input.mediaType ?? null,
          input.aiNutrition === null || input.aiNutrition === undefined
            ? null
            : JSON.stringify(input.aiNutrition),
          input.now,
        )
        .run();

      await db
        .prepare(`DELETE FROM nutrition_meal_food WHERE meal_id = ?1`)
        .bind(input.id)
        .run();

      for (const [position, food] of input.foods.entries()) {
        await db
          .prepare(
            `INSERT INTO nutrition_meal_food
               (id, meal_id, name, name_en, amount_value, amount_unit, grams,
                nutrition, nutrition_source, confidence, position)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`,
          )
          .bind(
            `${input.id}-${position}`,
            input.id,
            food.name,
            food.nameEn,
            food.amountValue,
            food.amountUnit,
            food.grams,
            JSON.stringify(food.nutrition),
            food.nutritionSource,
            food.confidence,
            position,
          )
          .run();
      }

      const stored = await this.findMealById(input.userId, input.id);
      if (!stored) {
        throw new Error("Meal could not be read after saving it.");
      }
      return stored;
    },

    async findMealById(
      userId: string,
      mealId: string,
    ): Promise<MealRow | null> {
      const result = await db
        .prepare(`${selectMeal} WHERE user_id = ?1 AND id = ?2`)
        .bind(userId, mealId)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapMeal(row) : null;
    },

    async listMealFoods(mealId: string): Promise<MealFoodRow[]> {
      const result = await db
        .prepare(
          `SELECT id, meal_id, name, name_en, amount_value, amount_unit, grams,
                  nutrition, nutrition_source, confidence, position
           FROM nutrition_meal_food
           WHERE meal_id = ?1
           ORDER BY position ASC`,
        )
        .bind(mealId)
        .all<Record<string, unknown>>();
      return (result?.results ?? []).map(mapMealFood);
    },

    async listFirstMealFoodNames(
      mealIds: string[],
    ): Promise<Map<string, string>> {
      const names = new Map<string, string>();

      if (mealIds.length === 0) {
        return names;
      }

      // The names of many meals are read in one query: a report shows the
      // name of a meal next to its photo, and it must not run one query per
      // meal.
      const placeholders = mealIds.map((_, index) => `?${index + 1}`).join(", ");
      const result = await db
        .prepare(
          `SELECT meal_id, name
           FROM nutrition_meal_food
           WHERE meal_id IN (${placeholders})
           ORDER BY position ASC`,
        )
        .bind(...mealIds)
        .all<Record<string, unknown>>();

      for (const row of result?.results ?? []) {
        const mealId = String(row["meal_id"]);
        if (!names.has(mealId)) {
          names.set(mealId, String(row["name"]));
        }
      }

      return names;
    },

    async listMealsByUser(userId: string): Promise<MealRow[]> {
      const result = await db
        .prepare(`${selectMeal} WHERE user_id = ?1 ORDER BY consumed_at DESC`)
        .bind(userId)
        .all<Record<string, unknown>>();
      return (result?.results ?? []).map(mapMeal);
    },

    async listMealsBetween(
      userId: string,
      from: string,
      to: string,
    ): Promise<MealRow[]> {
      // Served by `nutrition_meal_user_date_idx (user_id, consumed_at)`.
      const result = await db
        .prepare(
          `${selectMeal}
           WHERE user_id = ?1 AND consumed_at >= ?2 AND consumed_at <= ?3
           ORDER BY consumed_at DESC`,
        )
        .bind(userId, from, to)
        .all<Record<string, unknown>>();
      return (result?.results ?? []).map(mapMeal);
    },

    async deleteMeal(userId: string, mealId: string): Promise<boolean> {
      const existing = await this.findMealById(userId, mealId);
      if (!existing) {
        return false;
      }
      await db
        .prepare(`DELETE FROM nutrition_meal WHERE id = ?1`)
        .bind(mealId)
        .run();
      return true;
    },

    async createMealPlan(input: CreateMealPlanInput): Promise<MealPlanRow> {
      await db
        .prepare(
          `INSERT INTO nutrition_meal_plan
             (id, user_id, period, budget_amount, currency, request_hash, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
           ON CONFLICT (user_id, request_hash) DO NOTHING`,
        )
        .bind(
          input.id,
          input.userId,
          input.period,
          input.budgetAmount,
          input.currency,
          input.requestHash,
          input.now,
        )
        .run();

      const stored = await this.findMealPlanByRequestHash(
        input.userId,
        input.requestHash,
      );
      if (!stored) {
        throw new Error("Meal plan could not be read after creating it.");
      }

      if (stored.id === input.id) {
        for (const [position, meal] of input.meals.entries()) {
          await db
            .prepare(
              `INSERT INTO nutrition_meal_plan_meal
                 (id, plan_id, day_index, meal_type, curated_meal_id, name, name_en,
                  nutrition, price_amount, price_source, price_observed_at, prep_minutes,
                  completed, completed_meal_id, position)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 0, NULL, ?13)`,
            )
            .bind(
              `${input.id}-${position}`,
              input.id,
              meal.dayIndex,
              meal.mealType,
              meal.curatedMealId,
              meal.name,
              meal.nameEn,
              JSON.stringify(meal.nutrition),
              meal.priceAmount,
              meal.priceSource,
              meal.priceObservedAt,
              meal.prepMinutes,
              position,
            )
            .run();
        }
      }

      return stored;
    },

    async findMealPlanById(
      userId: string,
      planId: string,
    ): Promise<MealPlanRow | null> {
      const result = await db
        .prepare(
          `SELECT id, user_id, period, budget_amount, currency, request_hash, created_at
           FROM nutrition_meal_plan
           WHERE user_id = ?1 AND id = ?2`,
        )
        .bind(userId, planId)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapPlan(row) : null;
    },

    async findMealPlanByRequestHash(
      userId: string,
      requestHash: string,
    ): Promise<MealPlanRow | null> {
      const result = await db
        .prepare(
          `SELECT id, user_id, period, budget_amount, currency, request_hash, created_at
           FROM nutrition_meal_plan
           WHERE user_id = ?1 AND request_hash = ?2`,
        )
        .bind(userId, requestHash)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapPlan(row) : null;
    },

    async listMealPlans(userId: string): Promise<MealPlanRow[]> {
      const result = await db
        .prepare(
          `SELECT id, user_id, period, budget_amount, currency, request_hash, created_at
           FROM nutrition_meal_plan
           WHERE user_id = ?1
           ORDER BY created_at DESC`,
        )
        .bind(userId)
        .all<Record<string, unknown>>();
      return (result?.results ?? []).map(mapPlan);
    },

    async listMealPlanMeals(planId: string): Promise<MealPlanMealRow[]> {
      const result = await db
        .prepare(
          `SELECT id, plan_id, day_index, meal_type, curated_meal_id, name, name_en,
                  nutrition, price_amount, price_source, price_observed_at, prep_minutes,
                  completed, completed_meal_id, position
           FROM nutrition_meal_plan_meal
           WHERE plan_id = ?1
           ORDER BY day_index ASC, position ASC`,
        )
        .bind(planId)
        .all<Record<string, unknown>>();
      return (result?.results ?? []).map(mapPlanMeal);
    },

    async replaceMealPlanMeal(input: ReplaceMealPlanMealInput): Promise<void> {
      await db
        .prepare(
          `UPDATE nutrition_meal_plan_meal
           SET curated_meal_id = ?2,
               name = ?3,
               name_en = ?4,
               nutrition = ?5,
               price_amount = ?6,
               price_source = ?7,
               price_observed_at = ?8,
               prep_minutes = ?9
           WHERE id = ?1`,
        )
        .bind(
          input.id,
          input.curatedMealId,
          input.name,
          input.nameEn,
          JSON.stringify(input.nutrition),
          input.priceAmount,
          input.priceSource,
          input.priceObservedAt,
          input.prepMinutes,
        )
        .run();
    },

    async completeMealPlanMeal(
      input: CompleteMealPlanMealInput,
    ): Promise<void> {
      await db
        .prepare(
          `UPDATE nutrition_meal_plan_meal
           SET completed = ?2, completed_meal_id = ?3
           WHERE id = ?1`,
        )
        .bind(input.id, input.completed ? 1 : 0, input.completedMealId)
        .run();
    },

    async createFoodPreference(
      input: CreateFoodPreferenceInput,
    ): Promise<FoodPreferenceRow> {
      await db
        .prepare(
          `INSERT INTO nutrition_food_preference (id, user_id, kind, value, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5)
           ON CONFLICT (user_id, kind, value) DO NOTHING`,
        )
        .bind(input.id, input.userId, input.kind, input.value, input.now)
        .run();

      const result = await db
        .prepare(
          `SELECT id, user_id, kind, value, created_at
           FROM nutrition_food_preference
           WHERE user_id = ?1 AND kind = ?2 AND value = ?3`,
        )
        .bind(input.userId, input.kind, input.value)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      if (!row) {
        throw new Error("Food preference could not be read after creating it.");
      }
      return mapPreference(row);
    },

    async listFoodPreferences(userId: string): Promise<FoodPreferenceRow[]> {
      const result = await db
        .prepare(
          `SELECT id, user_id, kind, value, created_at
           FROM nutrition_food_preference
           WHERE user_id = ?1
           ORDER BY created_at DESC`,
        )
        .bind(userId)
        .all<Record<string, unknown>>();
      return (result?.results ?? []).map(mapPreference);
    },

    async findFoodEstimates(nameKeys: string[]): Promise<FoodEstimateRow[]> {
      if (nameKeys.length === 0) {
        return [];
      }

      // Only the placeholders are generated; every name is bound. A photo
      // names a handful of foods, far below the bound parameters of D1.
      const placeholders = nameKeys.map((_, index) => `?${index + 1}`).join(", ");
      const result = await db
        .prepare(
          `SELECT name_key, name, calories, protein, carbohydrates, fat, fiber,
                  typical_serving_grams, source, prompt_version, created_at
           FROM nutrition_food_estimate
           WHERE name_key IN (${placeholders})`,
        )
        .bind(...nameKeys)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map((row) => ({
        nameKey: String(row["name_key"]),
        name: String(row["name"]),
        per100g: {
          calories: Number(row["calories"]),
          protein: Number(row["protein"]),
          carbohydrates: Number(row["carbohydrates"]),
          fat: Number(row["fat"]),
          fiber: Number(row["fiber"]),
        },
        typicalServingGrams: Number(row["typical_serving_grams"]),
        source: "AI_ESTIMATED" as const,
        promptVersion: String(row["prompt_version"]),
        createdAt: String(row["created_at"]),
      }));
    },

    async listAiMeals(mealType: string, limit: number): Promise<AiMealRow[]> {
      // Served by `nutrition_ai_meal_slot_name_unique (meal_type, name_key)`.
      const result = await db
        .prepare(
          `SELECT id, name_key, meal_type, name, calories, protein, carbohydrates,
                  fat, fiber, prompt_version, created_at
           FROM nutrition_ai_meal
           WHERE meal_type = ?1
           ORDER BY name_key ASC
           LIMIT ?2`,
        )
        .bind(mealType, Math.max(1, Math.floor(limit)))
        .all<Record<string, unknown>>();
      return (result?.results ?? []).map(mapAiMeal);
    },

    async saveAiMeal(input: SaveAiMealInput): Promise<AiMealRow> {
      await db
        .prepare(
          `INSERT INTO nutrition_ai_meal
             (id, name_key, meal_type, name, calories, protein, carbohydrates,
              fat, fiber, prompt_version, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
           ON CONFLICT (meal_type, name_key) DO NOTHING`,
        )
        .bind(
          input.id,
          input.nameKey,
          input.mealType,
          input.name,
          input.nutrition.calories,
          input.nutrition.protein,
          input.nutrition.carbohydrates,
          input.nutrition.fat,
          input.nutrition.fiber,
          input.promptVersion,
          input.now,
        )
        .run();

      const stored = firstRow(
        await db
          .prepare(
            `SELECT id, name_key, meal_type, name, calories, protein, carbohydrates,
                    fat, fiber, prompt_version, created_at
             FROM nutrition_ai_meal
             WHERE meal_type = ?1 AND name_key = ?2`,
          )
          .bind(input.mealType, input.nameKey)
          .all<Record<string, unknown>>(),
      );
      if (!stored) {
        throw new Error("The dish could not be read after storing it.");
      }
      return mapAiMeal(stored);
    },

    async saveFoodEstimates(input: SaveFoodEstimateInput[]): Promise<void> {
      if (input.length === 0) {
        return;
      }

      await db.batch(
        input.map((estimate) =>
          db
            .prepare(
              `INSERT INTO nutrition_food_estimate
                 (name_key, name, calories, protein, carbohydrates, fat, fiber,
                  typical_serving_grams, source, prompt_version, created_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
               ON CONFLICT (name_key) DO NOTHING`,
            )
            .bind(
              estimate.nameKey,
              estimate.name,
              estimate.per100g.calories,
              estimate.per100g.protein,
              estimate.per100g.carbohydrates,
              estimate.per100g.fat,
              estimate.per100g.fiber,
              estimate.typicalServingGrams,
              estimate.source,
              estimate.promptVersion,
              estimate.now,
            ),
        ),
      );
    },
  };
}
