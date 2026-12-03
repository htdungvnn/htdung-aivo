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
 * Copy one field of the answer onto the domain, when the answer carries it.
 *
 * The key and the value are read through the same generic, so the field that
 * is read is also the field that is written, and no per-field cast is needed.
 */
function copyDomainField<K extends keyof DimensionDomain>(
  domain: DimensionDomain,
  answer: Partial<DimensionDomain>,
  key: K,
): void {
  const value = answer[key];

  if (value) {
    domain[key] = value;
  }
}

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

  // The response is a union of per-dimension shapes, so the part that
  // belongs to the asked dimension is read through the domain shape itself.
  const answer = response as Partial<DimensionDomain>;

  switch (dimension) {
    case "body":
      copyDomainField(domain, answer, "body");
      copyDomainField(domain, answer, "goal");
      return domain;
    case "nutrition":
      copyDomainField(domain, answer, "nutrition");
      return domain;
    case "workout":
      copyDomainField(domain, answer, "workout");
      return domain;
    case "movement":
      copyDomainField(domain, answer, "movement");
      return domain;
    case "recovery":
      copyDomainField(domain, answer, "recovery");
      return domain;
    case "insights":
      domain.insights = answer.insights ?? [];
      return domain;
  }
}
