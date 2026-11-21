import { describe, expect, it } from "vitest";

import { buildInsights, buildWeeklyReport } from "@aivo/analytics";
import { dictionaries } from "@aivo/i18n";

/**
 * The keys of the engine have to exist in the dictionary.
 *
 * The engine returns the key of a sentence and never the sentence itself, so
 * a key that is not in the dictionary renders as the key in the interface.
 * This suite is the guard: it builds a report and a set of insights and
 * proves that every key they carry exists in both languages.
 *
 * The suite lives in the API app because it is the only place where the
 * engine and the dictionary meet: the engine must not depend on the copy.
 */
function keysOf(value: unknown, found: string[] = []): string[] {
  if (typeof value === "string") {
    return found;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      keysOf(item, found);
    }

    return found;
  }

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;

    if (typeof record.key === "string") {
      found.push(record.key);
    }

    for (const nested of Object.values(record)) {
      keysOf(nested, found);
    }
  }

  return found;
}

describe("the keys of the engine", () => {
  it("exist in both languages", () => {
    const report = buildWeeklyReport({
      periodStart: "2026-11-09",
      periodEnd: "2026-11-15",
      hasBaseline: true,
      sessions: [],
      previousSessions: [],
      plannedSessions: 4,
      nutritionDays: [],
      mealPhotos: [],
      previousNutritionDays: [],
      targetCalories: 2000,
      targetProteinGrams: 140,
      missionDays: [],
      previousMissionDays: [],
      currentStreak: 12,
      longestStreak: 24,
      goalType: "weight_loss",
      goalStartWeightKg: 75,
      goalTargetWeightKg: 68,
      currentWeightKg: 70.9,
      weekAverageWeightKg: 71.2,
      previousWeekAverageWeightKg: 71.6,
      weekStartWeightKg: 71.4,
      bodyMeasurements: [],
      activityTracked: true,
      steps: 42000,
      dailyStepTarget: 8000,
      activeMinutes: null,
      activeCalories: null,
      recoveryState: "recovery_recommended",
      averageSleepMinutes: 432,
      sleepTargetMinutes: 450,
      recoveryMissingInputs: [],
    } as never);

    const keys = keysOf(report.content);

    expect(keys.length).toBeGreaterThan(0);

    for (const key of keys) {
      expect(dictionaries.vi, `missing in vi: ${key}`).toHaveProperty(key);
      expect(dictionaries.en, `missing in en: ${key}`).toHaveProperty(key);
    }
  });

  it("exist in both languages for the insights", () => {
    const insights = buildInsights({
      recoveryState: "recovery_recommended",
      goalProgress: 0.2,
      proteinAdherence: 0.4,
      calorieAdherence: 0.5,
      previousCompletedSessions: 1,
      completedSessions: 3,
      movementTrend: "up",
      movementQuality: 72,
      weightTrend: "down",
      weightChangeKg: -1.2,
      createdAt: "2026-11-16T00:00:00.000Z",
    } as never);

    const keys = keysOf(insights);

    expect(keys.length).toBeGreaterThan(0);

    for (const key of keys) {
      expect(dictionaries.vi, `missing in vi: ${key}`).toHaveProperty(key);
      expect(dictionaries.en, `missing in en: ${key}`).toHaveProperty(key);
    }
  });
});
