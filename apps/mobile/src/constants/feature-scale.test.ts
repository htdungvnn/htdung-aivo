import { describe, expect, it } from "vitest";

import {
  AnalysisRadius,
  AnalysisSpacing,
} from "@/features/analysis/scale";
import {
  CoachRadius,
  CoachSpacing,
} from "@/features/coach/scale";
import {
  DashboardRadius,
  DashboardSpacing,
} from "@/features/dashboard/scale";
import {
  NutritionRadius,
  NutritionSpacing,
} from "@/features/nutrition/scale";
import {
  OnboardingRadius,
  OnboardingSpacing,
} from "@/features/onboarding/scale";
import {
  ScheduleRadius,
  ScheduleSpacing,
} from "@/features/schedule/scale";

import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { ForestRadius, ForestSpacing } from "@/constants/forest-scale";

/**
 * The scale of the features is one scale.
 *
 * Six feature themes used to carry the same spacing table and the same
 * radius table, so a change to the scale had to be applied six times and
 * the six copies could drift apart. The coach had already drifted: its
 * radius table was a step smaller than the other five.
 */
describe("the shared scale of the features", () => {
  it("carries the spacing of the design system", () => {
    expect(FeatureSpacing).toEqual({
      xs: 4,
      sm: 8,
      md: 12,
      lg: 16,
      xl: 24,
      xxl: 32,
    });
  });

  it("carries the radius of the design system", () => {
    expect(FeatureRadius).toEqual({
      xs: 4,
      sm: 8,
      md: 12,
      lg: 16,
      xl: 24,
      xxl: 32,
      pill: 999,
    });
  });

  it("gives every feature the same spacing", () => {
    for (const spacing of [
      NutritionSpacing,
      ScheduleSpacing,
      OnboardingSpacing,
      AnalysisSpacing,
      CoachSpacing,
      DashboardSpacing,
    ]) {
      expect(spacing).toBe(FeatureSpacing);
    }
  });

  it("gives every feature the same radius", () => {
    for (const radius of [
      NutritionRadius,
      ScheduleRadius,
      OnboardingRadius,
      CoachRadius,
      DashboardRadius,
    ]) {
      expect(radius).toBe(FeatureRadius);
    }
  });

  it("gives the analysis the radii of the forest field", () => {
    // The analysis is the second view of the AI assistant, so it follows the
    // forest field with the Home page and the Plan page: its cards are a
    // card of the forest field and its tiles are a step smaller.
    expect(AnalysisSpacing).toBe(ForestSpacing);
    expect(AnalysisRadius.card).toBe(ForestRadius.lg);
    expect(AnalysisRadius.tile).toBe(ForestRadius.md);

    // Every radius of the forest field is still there.
    for (const [radius, value] of Object.entries(ForestRadius)) {
      if (radius === "card" || radius === "pill") {
        continue;
      }

      expect(AnalysisRadius[radius as keyof typeof AnalysisRadius]).toBe(value);
    }
  });
});
