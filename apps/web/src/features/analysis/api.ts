import type {
  AnalysisOverview,
  AnalysisPeriod,
  BodyAnalysisResponse,
  InsightListResponse,
  MovementAnalysisResponse,
  NutritionAnalysisResponse,
  RecoveryAnalysisResponse,
  WorkoutAnalysisResponse,
} from "@aivo/types";
import type { AnalysisDimensionResponse } from "@aivo/types";
import {
  dimensionPath,
  narrowDimension,
  type AnalysisDimension,
  type DimensionDomain,
} from "@aivo/analysis-content";

import { API_BASE_URL, ApiError, toApiError } from "@/src/lib/api";

/**
 * The analysis client for the AIVO API.
 *
 * The web app is a UI only: it never calculates a metric, a trend or a
 * moving average. The server owns the numbers, the client renders them.
 */

/**
 * The periods the analysis offers: a week and a month. The API still accepts
 * the longer periods, so an old link keeps working.
 */
export const ANALYSIS_PERIODS: AnalysisPeriod[] = ["7d", "30d"];

/**
 * The timezone of the client.
 *
 * A day of the analysis is a day of the user, so the client sends the
 * timezone of its own calendar and the server buckets the measurements
 * accordingly. The server never uses its own timezone.
 */
export function clientTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/**
 * Build the query of an analysis request.
 */
function buildQuery(period: AnalysisPeriod, timeZone: string): string {
  const parameters = new URLSearchParams({
    period,
    tz: timeZone,
  });

  return parameters.toString();
}

/**
 * Map a failed response onto a typed error.
 */
async function toAnalysisError(response: Response): Promise<ApiError> {
  return toApiError(response, "ANALYSIS_INTERNAL_ERROR");
}

/**
 * Read an analysis endpoint.
 */
async function read<T>(path: string, period: AnalysisPeriod): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}/analysis/${path}?${buildQuery(period, clientTimeZone())}`,
    { credentials: "include" },
  );

  if (!response.ok) {
    throw await toAnalysisError(response);
  }

  return (await response.json()) as T;
}

/**
 * The overview of the analysis.
 */
export async function getAnalysisOverview(
  period: AnalysisPeriod,
): Promise<AnalysisOverview> {
  return read<AnalysisOverview>("overview", period);
}

/**
 * The body analysis.
 */
export async function getBodyAnalysis(
  period: AnalysisPeriod,
): Promise<BodyAnalysisResponse> {
  return read<BodyAnalysisResponse>("body", period);
}

/**
 * The nutrition analysis.
 */
export async function getNutritionAnalysis(
  period: AnalysisPeriod,
): Promise<NutritionAnalysisResponse> {
  return read<NutritionAnalysisResponse>("nutrition", period);
}

/**
 * The workout analysis.
 */
export async function getWorkoutAnalysis(
  period: AnalysisPeriod,
): Promise<WorkoutAnalysisResponse> {
  return read<WorkoutAnalysisResponse>("workouts", period);
}

/**
 * The movement analysis.
 */
export async function getMovementAnalysis(
  period: AnalysisPeriod,
): Promise<MovementAnalysisResponse> {
  return read<MovementAnalysisResponse>("movement", period);
}

/**
 * The recovery analysis.
 */
export async function getRecoveryAnalysis(
  period: AnalysisPeriod,
): Promise<RecoveryAnalysisResponse> {
  return read<RecoveryAnalysisResponse>("recovery", period);
}

/**
 * The insights of the period.
 */
export async function getAnalysisInsights(
  period: AnalysisPeriod,
): Promise<InsightListResponse> {
  return read<InsightListResponse>("insights", period);
}

/**
 * Read one dimension of the analysis.
 *
 * The endpoint of a dimension answers with the domain of that dimension, so
 * the screen shows exactly what it asked for. The result is narrowed into
 * the shape the sections of the screen read.
 */
export async function readAnalysisDimension(
  dimension: AnalysisDimension,
  period: AnalysisPeriod,
): Promise<DimensionDomain> {
  const response = await read<AnalysisDimensionResponse>(
    dimensionPath(dimension),
    period,
  );

  return narrowDimension(dimension, response);
}
