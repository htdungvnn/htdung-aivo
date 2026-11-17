import type {
  AnalysisDimensionResponse,
  AnalysisOverview,
  AnalysisPeriod,
  BodyAnalysisResponse,
  InsightListResponse,
  MovementAnalysisResponse,
  NutritionAnalysisResponse,
  RecoveryAnalysisResponse,
  WorkoutAnalysisResponse,
} from "@aivo/types";
import {
  dimensionPath,
  narrowDimension,
  type AnalysisDimension,
  type DimensionDomain,
} from "@aivo/analysis-content";

import { API_BASE_URL } from "@/features/auth/constants";

/**
 * The analysis client for the AIVO API.
 *
 * The mobile app never calculates a metric, a trend or a moving average: the
 * server owns every number and the app only renders it.
 */

/**
 * The periods the screen offers: a week and a month. The API still accepts
 * the longer periods, so an old link keeps working.
 */
export const ANALYSIS_PERIODS: AnalysisPeriod[] = ["7d", "30d"];

/**
 * The error thrown when the API returns a non-2xx response.
 */
export class AnalysisApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "AnalysisApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 */
async function toAnalysisApiError(response: Response): Promise<AnalysisApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;

    if (typeof code === "string" && typeof message === "string") {
      return new AnalysisApiError(code, message);
    }
  } catch {
    // Fall through to the generic error below.
  }

  return new AnalysisApiError(
    "ANALYSIS_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

/**
 * The timezone of the device.
 *
 * A day of the analysis is a day of the user, so the app sends the timezone
 * of its own calendar and the server buckets the measurements accordingly.
 */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/**
 * Build the query of an analysis request.
 */
function buildQuery(period: AnalysisPeriod): string {
  const parameters = new URLSearchParams({
    period,
    tz: deviceTimeZone(),
  });

  return parameters.toString();
}

/**
 * Read an analysis endpoint.
 */
async function read<T>(
  token: string,
  path: string,
  period: AnalysisPeriod,
): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}/analysis/${path}?${buildQuery(period)}`,
    { headers: { authorization: `Bearer ${token}` } },
  );

  if (!response.ok) {
    throw await toAnalysisApiError(response);
  }

  return (await response.json()) as T;
}

/**
 * The overview of the analysis.
 */
export async function getAnalysisOverview(
  token: string,
  period: AnalysisPeriod,
): Promise<AnalysisOverview> {
  return read<AnalysisOverview>(token, "overview", period);
}

/**
 * The body analysis.
 */
export async function getBodyAnalysis(
  token: string,
  period: AnalysisPeriod,
): Promise<BodyAnalysisResponse> {
  return read<BodyAnalysisResponse>(token, "body", period);
}

/**
 * The nutrition analysis.
 */
export async function getNutritionAnalysis(
  token: string,
  period: AnalysisPeriod,
): Promise<NutritionAnalysisResponse> {
  return read<NutritionAnalysisResponse>(token, "nutrition", period);
}

/**
 * The workout analysis.
 */
export async function getWorkoutAnalysis(
  token: string,
  period: AnalysisPeriod,
): Promise<WorkoutAnalysisResponse> {
  return read<WorkoutAnalysisResponse>(token, "workouts", period);
}

/**
 * The movement analysis.
 */
export async function getMovementAnalysis(
  token: string,
  period: AnalysisPeriod,
): Promise<MovementAnalysisResponse> {
  return read<MovementAnalysisResponse>(token, "movement", period);
}

/**
 * The recovery analysis.
 */
export async function getRecoveryAnalysis(
  token: string,
  period: AnalysisPeriod,
): Promise<RecoveryAnalysisResponse> {
  return read<RecoveryAnalysisResponse>(token, "recovery", period);
}

/**
 * The insights of the period.
 */
export async function getAnalysisInsights(
  token: string,
  period: AnalysisPeriod,
): Promise<InsightListResponse> {
  return read<InsightListResponse>(token, "insights", period);
}

/**
 * Read one dimension of the analysis.
 *
 * The endpoint of a dimension answers with the domain of that dimension, so
 * the screen shows exactly what it asked for. The result is narrowed into
 * the shape the sections of the screen read.
 */
export async function readAnalysisDimension(
  token: string,
  dimension: AnalysisDimension,
  period: AnalysisPeriod,
): Promise<DimensionDomain> {
  const response = await read<AnalysisDimensionResponse>(
    token,
    dimensionPath(dimension),
    period,
  );

  return narrowDimension(dimension, response);
}
