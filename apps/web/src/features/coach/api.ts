import type {
  BodyStateResponse,
  CoachRecommendation,
  CoachRecommendationResponse,
  WorkoutSession,
  WorkoutSessionListResponse,
} from "@aivo/types";

import { API_BASE_URL, ApiError, toApiError } from "@/src/lib/api";

/**
 * The coach client for the AIVO API.
 *
 * The web app is a UI only: it never calculates a body state and never
 * decides which exercise the user should do next. It asks the server, and it
 * renders what the server answers.
 */

/** Map a failed response onto a typed error. */
async function toCoachError(response: Response): Promise<ApiError> {
  return toApiError(response, "COACH_INTERNAL_ERROR" as never);
}

export { ApiError };

/**
 * The workout sessions of the user.
 */
export async function getWorkoutSessions(): Promise<WorkoutSession[]> {
  const response = await fetch(`${API_BASE_URL}/coach/workout-sessions`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toCoachError(response);
  }

  const body = (await response.json()) as WorkoutSessionListResponse;

  return body.sessions;
}

/**
 * One workout session of the user.
 *
 * The identifier is the one of the server, not the one the device generated:
 * the server looks the session up by the identifier of the device, so the
 * list and the detail speak about the same session.
 */
export async function getWorkoutSession(
  sessionId: string,
): Promise<WorkoutSession> {
  const response = await fetch(
    `${API_BASE_URL}/coach/workout-sessions/${encodeURIComponent(sessionId)}`,
    { credentials: "include" },
  );

  if (!response.ok) {
    throw await toCoachError(response);
  }

  return (await response.json()) as WorkoutSession;
}

/**
 * The body state of the user.
 */
export async function getBodyState(): Promise<BodyStateResponse> {
  const response = await fetch(`${API_BASE_URL}/coach/body-state`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toCoachError(response);
  }

  return (await response.json()) as BodyStateResponse;
}

/**
 * The recommendations of the coach.
 */
export async function getRecommendations(): Promise<{
  recommendations: CoachRecommendation[];
  aiUnavailable: boolean;
}> {
  const response = await fetch(`${API_BASE_URL}/coach/recommendations`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toCoachError(response);
  }

  return (await response.json()) as CoachRecommendationResponse;
}
