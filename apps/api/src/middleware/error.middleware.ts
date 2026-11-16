import type { ApiErrorCode } from "@aivo/types";

import { AuthError } from "../features/auth/auth.errors";
import { AnalysisError } from "../features/analysis/analysis.errors";
import { BodyError } from "../features/body/body.errors";
import { CoachError } from "../features/coach/coach.errors";
import { MissionsError } from "../features/missions/missions.errors";
import { OnboardingError } from "../features/onboarding/onboarding.errors";
import { ProfileError } from "../features/profile/profile.errors";
import { NutritionError } from "../features/nutrition/nutrition.errors";
import { ScheduleError } from "../features/schedule/schedule.errors";
import { SubscriptionError } from "../features/billing/billing.errors";
import { WeeklyReportError } from "../features/weekly-report/weekly-report.errors";

/**
 * The public shape of an error response.
 */
export type ApiErrorBody = {
  error: {
    code: ApiErrorCode;
    message: string;
  };
};

/**
 * Build a JSON error response with the stable public error shape.
 */
export function errorResponse(
  code: ApiErrorCode,
  message: string,
  status: number,
): Response {
  const body: ApiErrorBody = { error: { code, message } };
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

/**
 * Map any thrown value onto a safe public error response.
 *
 * Internal failures never leak their message; they are reported as a generic
 * internal error.
 */
export function toErrorResponse(error: unknown): Response {
  if (error instanceof AuthError) {
    return errorResponse(error.code, error.message, error.status);
  }
  if (error instanceof OnboardingError) {
    return errorResponse(error.code, error.message, error.status);
  }
  if (error instanceof NutritionError) {
    return errorResponse(error.code, error.message, error.status);
  }
  if (error instanceof CoachError) {
    return errorResponse(error.code, error.message, error.status);
  }
  if (error instanceof AnalysisError) {
    return errorResponse(error.code, error.message, error.status);
  }
  if (error instanceof MissionsError) {
    return errorResponse(error.code, error.message, error.status);
  }
  if (error instanceof ScheduleError) {
    return errorResponse(error.code, error.message, error.status);
  }
  if (error instanceof WeeklyReportError) {
    return errorResponse(error.code, error.message, error.status);
  }
  if (error instanceof SubscriptionError) {
    return errorResponse(error.code, error.message, error.status);
  }
  if (error instanceof BodyError) {
    return errorResponse(error.code, error.message, error.status);
  }
  if (error instanceof ProfileError) {
    return errorResponse(error.code, error.message, error.status);
  }
  return errorResponse(
    "AUTH_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
    500,
  );
}
