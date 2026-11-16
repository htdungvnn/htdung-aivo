import type {
  AnalysisInsight,
  BodyAnalysis,
  MovementAnalysis,
  NutritionAnalysis,
  RecoveryAnalysis,
  WorkoutAnalysis,
} from "@aivo/types";
import type { AnalysisDimensionResponse } from "@aivo/types";

import type { AnalysisDimension } from "./dimensions";

/**
 * The path of a dimension on the API.
 *
 * The API reads the analysis one dimension at a time under
 * `/analysis/<dimension>`. The path is built here so both clients ask the
 * server for the same thing.
 */
export function dimensionPath(dimension: AnalysisDimension): string {
  return dimension === "workout" ? "workouts" : dimension;
}

/**
 * The domain of a dimension, as the API answers it.
 *
 * The overview carries every domain, and the endpoint of a dimension carries
 * only one. The shape below accepts both, so the same section renders the
 * same numbers wherever the numbers came from.
 */
export type DimensionDomain = {
  /** The first day of the period, as `YYYY-MM-DD`. */
  from: string;
  /** The last day of the period, as `YYYY-MM-DD`. */
  to: string;
  body?: BodyAnalysis;
  goal?: {
    type: "weight_loss" | "weight_gain" | "maintain" | "unknown";
    progressPercent: number | null;
  };
  nutrition?: NutritionAnalysis;
  workout?: WorkoutAnalysis;
  movement?: MovementAnalysis;
  recovery?: RecoveryAnalysis;
  insights?: AnalysisInsight[];
};

/**
 * Narrow the answer of a dimension endpoint into the domain of the screen.
 *
 * The endpoint answers with the domain of the dimension it was asked for, so
 * the narrowing only reads the part that belongs to it. An answer that
 * carries nothing stays empty, and the screen shows the missing state
 * instead of a broken section.
 */
export function narrowDimension(
  dimension: AnalysisDimension,
  response: AnalysisDimensionResponse,
): DimensionDomain {
  const domain: DimensionDomain = {
    from: response.from,
    to: response.to,
  };

  switch (dimension) {
    case "body": {
      const body = (response as { body?: BodyAnalysis }).body;
      const goal = (response as { goal?: DimensionDomain["goal"] }).goal;

      if (body) {
        domain.body = body;
      }

      if (goal) {
        domain.goal = goal;
      }

      return domain;
    }
    case "nutrition": {
      const nutrition = (response as { nutrition?: NutritionAnalysis })
        .nutrition;

      if (nutrition) {
        domain.nutrition = nutrition;
      }

      return domain;
    }
    case "workout": {
      const workout = (response as { workout?: WorkoutAnalysis }).workout;

      if (workout) {
        domain.workout = workout;
      }

      return domain;
    }
    case "movement": {
      const movement = (response as { movement?: MovementAnalysis }).movement;

      if (movement) {
        domain.movement = movement;
      }

      return domain;
    }
    case "recovery": {
      const recovery = (response as { recovery?: RecoveryAnalysis }).recovery;

      if (recovery) {
        domain.recovery = recovery;
      }

      return domain;
    }
    case "insights": {
      const insights = (response as { insights?: AnalysisInsight[] }).insights;

      domain.insights = insights ?? [];

      return domain;
    }
  }
}
