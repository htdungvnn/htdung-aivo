import { describe, expect, it } from "vitest";

import type {
  WeeklyComparison,
  WeeklyFocusKind,
  WeeklyImprovementKind,
  WeeklyInsightKind,
  WeeklyRecoverySummary,
  WeeklyReportDetailLevel,
  WeeklyReportSection,
} from "@aivo/types";

import { dictionaries, en, vi } from "./index";
import {
  weeklyDeliveryDayKey,
  weeklyDetailLevelKey,
  weeklyFocusKindKey,
  weeklyImprovementKindKey,
  weeklyInsightKindKey,
  weeklyMetricKey,
  weeklyRecoveryInputKey,
  weeklyRecoveryStateKey,
  weeklySectionKey,
  weeklyTrendKey,
  weeklyUnitKey,
} from "./weekly-report";

/**
 * The keys of the weekly report are built from the values the server sends,
 * so they cannot be typed as a plain template literal. The helpers below map
 * every value onto its key, and this test proves that every key they build
 * exists in both languages: a missing key would silently render the key
 * itself at runtime.
 */
describe("the keys of the weekly report", () => {
  it("translates every section in both languages", () => {
    const sections: WeeklyReportSection[] = [
      "OVERVIEW",
      "GOAL",
      "TRAINING",
      "NUTRITION",
      "ACTIVITY",
      "RECOVERY",
      "MISSIONS",
      "ACHIEVEMENTS",
      "INSIGHTS",
      "NEXT_WEEK",
    ];

    for (const section of sections) {
      const key = weeklySectionKey(section);

      expect(vi[key]).toBeDefined();
      expect(en[key]).toBeDefined();
    }
  });

  it("translates every kind of insight in both languages", () => {
    const kinds: WeeklyInsightKind[] = [
      "TRAINING",
      "NUTRITION",
      "RECOVERY",
      "ACTIVITY",
      "BODY",
      "GOAL",
      "MISSIONS",
    ];

    for (const kind of kinds) {
      const key = weeklyInsightKindKey(kind);

      expect(vi[key]).toBeDefined();
      expect(en[key]).toBeDefined();
    }
  });

  it("translates every kind of improvement in both languages", () => {
    const kinds: WeeklyImprovementKind[] = [
      "NUTRITION",
      "TRAINING",
      "RECOVERY",
      "ACTIVITY",
      "MISSIONS",
    ];

    for (const kind of kinds) {
      const key = weeklyImprovementKindKey(kind);

      expect(vi[key]).toBeDefined();
      expect(en[key]).toBeDefined();
    }
  });

  it("translates every kind of target in both languages", () => {
    const kinds: WeeklyFocusKind[] = [
      "WORKOUT",
      "PROTEIN",
      "CALORIES",
      "SLEEP",
      "MISSIONS",
      "ACTIVITY",
    ];

    for (const kind of kinds) {
      const key = weeklyFocusKindKey(kind);

      expect(vi[key]).toBeDefined();
      expect(en[key]).toBeDefined();
    }
  });

  it("translates every state of the recovery in both languages", () => {
    const states: WeeklyRecoverySummary["state"][] = [
      "ready",
      "mostly_ready",
      "moderate_recovery_needed",
      "recovery_recommended",
      "insufficient_data",
    ];

    for (const state of states) {
      const key = weeklyRecoveryStateKey(state);

      expect(vi[key]).toBeDefined();
      expect(en[key]).toBeDefined();
    }
  });

  it("translates every direction of a trend in both languages", () => {
    const directions: WeeklyComparison["direction"][] = [
      "up",
      "down",
      "stable",
    ];

    for (const direction of directions) {
      const key = weeklyTrendKey(direction);

      expect(vi[key]).toBeDefined();
      expect(en[key]).toBeDefined();
    }
  });

  it("translates every detail level in both languages", () => {
    const levels: WeeklyReportDetailLevel[] = ["FULL", "SUMMARY", "MINIMAL"];

    for (const level of levels) {
      const key = weeklyDetailLevelKey(level);

      expect(vi[key]).toBeDefined();
      expect(en[key]).toBeDefined();
    }
  });

  it("translates every day of the delivery in both languages", () => {
    for (let day = 0; day <= 6; day += 1) {
      const key = weeklyDeliveryDayKey(day);

      expect(vi[key]).toBeDefined();
      expect(en[key]).toBeDefined();
    }
  });

  it("translates every input of the recovery in both languages", () => {
    for (const input of ["sleep", "soreness", "energy"]) {
      const key = weeklyRecoveryInputKey(input);

      expect(vi[key]).toBeDefined();
      expect(en[key]).toBeDefined();
    }
  });

  it("translates every metric and unit of the overview in both languages", () => {
    const metrics = [
      "workout.sessions",
      "workout.minutes",
      "nutrition.calories",
      "nutrition.protein",
      "missions.completion",
      "streak.days",
      "goal.progress",
      "activity.steps",
    ];

    for (const metric of metrics) {
      const key = weeklyMetricKey(metric);

      expect(vi[key]).toBeDefined();
      expect(en[key]).toBeDefined();
    }

    const units = [
      "sessions",
      "min",
      "kcal",
      "g",
      "percent",
      "days",
      "steps",
      "kg",
    ];

    for (const unit of units) {
      const key = weeklyUnitKey(unit);

      expect(vi[key]).toBeDefined();
      expect(en[key]).toBeDefined();
    }
  });
});

describe("the dictionaries of AIVO", () => {
  it("carries every key in both languages", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(vi).sort());
  });

  it("exposes the weekly report in every locale", () => {
    for (const locale of Object.keys(dictionaries)) {
      expect(dictionaries[locale as "vi" | "en"]["weeklyReport.title"]).toBeDefined();
    }
  });
});
