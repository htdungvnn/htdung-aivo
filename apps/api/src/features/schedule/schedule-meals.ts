import {
  dayEnergyBalance,
  nextMealOption,
  planDayMeals,
  remainingEnergy,
  toLocalDateKey,
  type EnergyTarget,
  type MealOption,
  type MealSlot,
} from "@aivo/analytics";
import { MEALS, mealNutrition, normalizeFoodText } from "@aivo/nutrition-content";
import type { ScheduleEnergyBalance } from "@aivo/types";

import type {
  NutritionRepository,
  OnboardingRepository,
  ScheduleItemRow,
} from "../../db/types";
import type { FeatureGuard } from "../billing/billing.guard";
import { SubscriptionError } from "../billing/billing.errors";
import { momentWindow } from "../weekly-report/weekly-report.service";
import {
  isPlausibleMeal,
  SCHEDULE_MEAL_PROMPT_VERSION,
  type ScheduleMealAiProvider,
} from "./schedule-meal.ai.provider";

/**
 * The meals of the schedule.
 *
 * The data always comes first:
 *
 *   1. the dishes of the curated library that the user may eat;
 *   2. the dishes a model already wrote for the slot, shared by every user;
 *   3. a model writes a new dish only when 1 and 2 are exhausted, and the
 *      dish is stored for everyone.
 *
 * The engine of `packages/analytics` picks the dishes; this module only
 * gathers the data it needs, in bounded reads, and stores the result in the
 * metadata of the meal activities.
 */

/** A dish the schedule may suggest. */
export type MealEntry = MealOption & {
  name: string;
  nameEn: string | null;
  source: "AIVO_CURATED" | "AI_ESTIMATED";
};

/** The suggestion stored in the metadata of a meal activity. */
export type StoredMealSuggestion = {
  mealId: string;
  name: string;
  nameEn: string | null;
  calories: number;
  protein: number;
  source: MealEntry["source"];
};

/** The metadata of a meal activity the planner writes. */
export type MealMetadata = {
  suggestion: StoredMealSuggestion;
  shortlist: StoredMealSuggestion[];
  targetCalories: number;
  targetProteinGrams: number;
  seenMealIds: string[];
};

/** The prefix of the identifiers of the dishes a model wrote. */
const AI_MEAL_PREFIX = "ai-meal:";

/** The largest number of stored dishes of a slot that are read. */
const AI_MEALS_PER_SLOT = 100;

/** The part of an activity the planner reads. */
export type MealActivity = Pick<ScheduleItemRow, "id" | "type" | "titleKey">;

/** The slot of a meal activity, from the key of its title. */
export function mealSlotOf(item: Pick<ScheduleItemRow, "type" | "titleKey">): MealSlot | null {
  if (item.type !== "MEAL") {
    return null;
  }

  switch (item.titleKey) {
    case "schedule.item.meal.breakfast":
      return "BREAKFAST";
    case "schedule.item.meal.lunch":
      return "LUNCH";
    case "schedule.item.meal.dinner":
      return "DINNER";
    default:
      return null;
  }
}

function toStored(entry: MealEntry): StoredMealSuggestion {
  return {
    mealId: entry.id,
    name: entry.name,
    nameEn: entry.nameEn,
    calories: Math.round(entry.calories),
    protein: Math.round(entry.protein),
    source: entry.source,
  };
}

/** The dependencies of the planner. */
export type ScheduleMealPlannerDependencies = {
  nutritionRepository: NutritionRepository;
  onboardingRepository: OnboardingRepository;
  mealAiProvider: ScheduleMealAiProvider | null;
  locale: "vi" | "en";
  now: () => Date;
  /** Meters the dishes a model writes. Optional. */
  guard?: FeatureGuard | null;
};

export class ScheduleMealPlanner {
  constructor(private readonly deps: ScheduleMealPlannerDependencies) {}

  /**
   * The restrictions of the user: the allergens and the required diet.
   */
  private async restrictions(userId: string): Promise<{
    allergens: string[];
    requiredDiet: string[];
  }> {
    const profile = await this.deps.onboardingRepository.findProfile(userId);
    const allergens = (profile?.data.dietaryRestrictions ?? []).map((value) =>
      String(value).toLowerCase(),
    );
    const requiredDiet: string[] = [];

    if (profile?.data.nutritionStyle === "VEGETARIAN") {
      requiredDiet.push("vegetarian");
    }
    if (profile?.data.nutritionStyle === "VEGAN") {
      requiredDiet.push("vegan");
    }

    return { allergens, requiredDiet };
  }

  /**
   * The dishes of a set of slots: the curated library the user may eat, then
   * the dishes a model already wrote for those slots.
   */
  private async options(
    slots: readonly MealSlot[],
    restrictions: { allergens: string[]; requiredDiet: string[] },
  ): Promise<MealEntry[]> {
    const curated: MealEntry[] = MEALS.filter((meal) => {
      const allergens = meal.allergens.map((allergen) => allergen.toLowerCase());
      const hitsAllergen = restrictions.allergens.some((allergen) =>
        allergens.some((entry) => entry.includes(allergen)),
      );
      const diet = meal.diet.map((entry) => entry.toLowerCase());

      return (
        !hitsAllergen &&
        restrictions.requiredDiet.every((tag) => diet.includes(tag)) &&
        meal.mealTypes.some((type) => slots.includes(type as MealSlot))
      );
    }).map((meal) => {
      const nutrition = mealNutrition(meal);

      return {
        id: meal.id,
        mealTypes: meal.mealTypes,
        calories: nutrition.calories,
        protein: nutrition.protein,
        // A dish made only of drinks never fills a main meal slot.
        drinkOnly: meal.ingredients.every(
          (ingredient) => ingredient.food.category === "DRINK",
        ),
        name: meal.name,
        nameEn: meal.nameEn,
        source: "AIVO_CURATED" as const,
      };
    });

    const stored = await Promise.all(
      [...new Set(slots)].map((slot) =>
        this.deps.nutritionRepository.listAiMeals(slot, AI_MEALS_PER_SLOT),
      ),
    );

    const written: MealEntry[] = stored.flat().map((row) => ({
      id: `${AI_MEAL_PREFIX}${row.id}`,
      mealTypes: [row.mealType],
      calories: row.nutrition.calories,
      protein: row.nutrition.protein,
      name: row.name,
      nameEn: null,
      source: "AI_ESTIMATED" as const,
    }));

    return [...curated, ...written];
  }

  /**
   * The energy of a local day: the target of the plan and what was eaten.
   */
  async energy(
    userId: string,
    date: string,
    timeZone: string,
    burnedCalories: number | null,
  ): Promise<{ balance: ScheduleEnergyBalance; remaining: EnergyTarget | null }> {
    const window = momentWindow(date, date);
    const [plan, meals] = await Promise.all([
      this.deps.onboardingRepository.findInitialPlan(userId),
      this.deps.nutritionRepository.listMealsBetween(userId, window.from, window.to),
    ]);

    const eaten = meals.filter(
      (meal) => toLocalDateKey(new Date(meal.consumedAt), timeZone) === date,
    );
    const consumedCalories = eaten.reduce((sum, meal) => sum + meal.nutrition.calories, 0);
    const consumedProteinGrams = eaten.reduce((sum, meal) => sum + meal.nutrition.protein, 0);
    const target = plan?.data.nutrition ?? null;

    return {
      balance: dayEnergyBalance({
        targetCalories: target?.dailyCalories ?? null,
        consumedCalories,
        burnedCalories,
      }),
      remaining: remainingEnergy({
        targetCalories: target?.dailyCalories ?? null,
        targetProteinGrams: target?.proteinGrams ?? null,
        consumedCalories,
        consumedProteinGrams,
      }),
    };
  }

  /**
   * The suggestions of the meal slots still to come.
   *
   * @param upcoming The meal activities still to come, in the order of the
   *   day.
   * @returns The metadata of every meal activity that gets a dish, by id.
   */
  async suggest(
    userId: string,
    date: string,
    timeZone: string,
    upcoming: readonly MealActivity[],
  ): Promise<Map<string, MealMetadata>> {
    const result = new Map<string, MealMetadata>();
    const slotted = upcoming
      .map((item) => ({ item, slot: mealSlotOf(item) }))
      .filter((entry): entry is { item: MealActivity; slot: MealSlot } => entry.slot !== null);

    if (slotted.length === 0) {
      return result;
    }

    const [{ remaining }, restrictions] = await Promise.all([
      this.energy(userId, date, timeZone, null),
      this.restrictions(userId),
    ]);

    // Without a target the engine has nothing to aim at: no dish is guessed.
    if (!remaining) {
      return result;
    }

    const options = await this.options(
      slotted.map((entry) => entry.slot),
      restrictions,
    );
    const byId = new Map(options.map((option) => [option.id, option]));

    const plan = planDayMeals({
      slots: slotted.map((entry) => entry.slot),
      remaining,
      options,
    });

    plan.forEach((entry, index) => {
      const item = slotted[index]!.item;
      const choice = entry.choice ? byId.get(entry.choice.id) : undefined;

      if (!choice) {
        return;
      }

      result.set(item.id, {
        suggestion: toStored(choice),
        shortlist: entry.shortlist
          .map((option) => byId.get(option.id))
          .filter((option): option is MealEntry => option !== undefined)
          .map(toStored),
        targetCalories: entry.target.calories,
        targetProteinGrams: entry.target.proteinGrams,
        seenMealIds: [choice.id],
      });
    });

    return result;
  }

  /**
   * The next dish of a meal activity.
   *
   * @returns The new metadata, or `null` when no dish is left and no new dish
   *   could be written.
   */
  async swap(userId: string, row: ScheduleItemRow): Promise<MealMetadata | null> {
    const slot = mealSlotOf(row);
    const current = row.metadata as Partial<MealMetadata> | null;

    if (!slot || !current?.suggestion) {
      return null;
    }

    const target: EnergyTarget = {
      calories: current.targetCalories ?? current.suggestion.calories,
      proteinGrams: current.targetProteinGrams ?? current.suggestion.protein,
    };
    const seen = current.seenMealIds ?? [current.suggestion.mealId];
    const restrictions = await this.restrictions(userId);
    const options = await this.options([slot], restrictions);
    const next = nextMealOption({ slot, target, options, exclude: seen });
    const entry = next ? options.find((option) => option.id === next.id) : undefined;

    const chosen =
      entry ??
      (await this.writeNewMeal(userId, slot, target, options, seen, restrictions));

    if (!chosen) {
      return null;
    }

    return {
      suggestion: toStored(chosen),
      shortlist: current.shortlist ?? [],
      targetCalories: target.calories,
      targetProteinGrams: target.proteinGrams,
      seenMealIds: [...seen, chosen.id],
    };
  }

  /**
   * Ask a model for a new dish, check it and store it for every user.
   */
  private async writeNewMeal(
    userId: string,
    slot: MealSlot,
    target: EnergyTarget,
    options: MealEntry[],
    seen: string[],
    restrictions: { allergens: string[]; requiredDiet: string[] },
  ): Promise<MealEntry | null> {
    const provider = this.deps.mealAiProvider;

    if (!provider) {
      return null;
    }

    let reservation: Awaited<ReturnType<FeatureGuard["reserve"]>> | null = null;
    // The dish is metered like any replacement of a meal, so a user who swaps
    // past the library cannot spend without bound.
    if (this.deps.guard) {
      try {
        reservation = await this.deps.guard.reserve(userId, "MEAL_REPLACEMENT");
      } catch (error) {
        if (error instanceof SubscriptionError) {
          return null;
        }
        throw error;
      }
    }

    const names = new Map(options.map((option) => [option.id, option.name]));

    try {
      const meal = await provider.newMeal({
        slot,
        targetCalories: target.calories,
        targetProteinGrams: target.proteinGrams,
        avoid: seen.map((id) => names.get(id)).filter((name): name is string => !!name),
        restrictions: [...restrictions.allergens, ...restrictions.requiredDiet],
        locale: this.deps.locale,
        userId,
      });

      if (!meal || !isPlausibleMeal(meal)) {
        await reservation?.release();
        return null;
      }

      const row = await this.deps.nutritionRepository.saveAiMeal({
        id: crypto.randomUUID(),
        nameKey: normalizeFoodText(meal.name),
        mealType: slot,
        name: meal.name.trim(),
        nutrition: {
          calories: meal.calories,
          protein: meal.protein,
          carbohydrates: meal.carbohydrates,
          fat: meal.fat,
          fiber: 0,
        },
        promptVersion: SCHEDULE_MEAL_PROMPT_VERSION,
        now: this.deps.now().toISOString(),
      });

      await reservation?.commit();

      const entry: MealEntry = {
        id: `${AI_MEAL_PREFIX}${row.id}`,
        mealTypes: [slot],
        calories: row.nutrition.calories,
        protein: row.nutrition.protein,
        name: row.name,
        nameEn: null,
        source: "AI_ESTIMATED",
      };

      // A dish of the same name may already be stored and already seen: it is
      // not a new dish for this user.
      return seen.includes(entry.id) ? null : entry;
    } catch (error) {
      await reservation?.release();
      throw error;
    }
  }
}

