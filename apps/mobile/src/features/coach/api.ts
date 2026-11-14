import type {
  BodyStateResponse,
  CoachRecommendationResponse,
  ExerciseId,
  WorkoutSession,
  WorkoutSessionListResponse,
} from "@aivo/types";

import { API_BASE_URL } from "@/features/auth/constants";

/**
 * The coach client for the AIVO API.
 *
 * The mobile app measures the session and uploads the metrics. It never
 * calculates a body state and never decides which exercise the user should
 * do next: the server owns those decisions.
 */

/** The error thrown when the API returns a non-2xx response. */
export class CoachApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "CoachApiError";
    this.code = code;
  }
}

/**
 * Parse an API error response into a typed error.
 */
async function toCoachApiError(response: Response): Promise<CoachApiError> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = body.error?.code;
    const message = body.error?.message;

    if (typeof code === "string" && typeof message === "string") {
      return new CoachApiError(code, message);
    }
  } catch {
    // Fall through to the generic error below.
  }

  return new CoachApiError(
    "COACH_INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}

/**
 * The metrics of one exercise of an uploaded session.
 */
export type ExerciseUpload = {
  exerciseId: ExerciseId;
  sets: number;
  targetReps?: number;
  detectedReps: number;
  validReps: number;
  averageRepDurationMs?: number;
  averageRangeOfMotion?: {
    minimumAngle?: number;
    maximumAngle?: number;
  };
  formIssues: { ruleId: string; count: number }[];
};

/**
 * The body of a session upload.
 */
export type WorkoutSessionUpload = {
  sessionId: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  perceivedExertion?: number;
  exercises: ExerciseUpload[];
  device: {
    platform: "ios" | "android" | "web" | "unknown";
    processingMode:
      | "offline_mediapipe"
      | "offline_mediapipe_low_power"
      | "manual"
      | "unknown";
  };
};

/**
 * Upload a workout session.
 *
 * The upload is idempotent on the session identifier, so a retry on a flaky
 * connection never creates a second session.
 */
export async function uploadWorkoutSession(
  token: string,
  upload: WorkoutSessionUpload,
): Promise<WorkoutSession> {
  const response = await fetch(`${API_BASE_URL}/coach/workout-sessions`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(upload),
  });

  if (!response.ok) {
    throw await toCoachApiError(response);
  }

  return (await response.json()) as WorkoutSession;
}

/**
 * The workout sessions of the user.
 */
export async function listWorkoutSessions(
  token: string,
): Promise<WorkoutSession[]> {
  const response = await fetch(`${API_BASE_URL}/coach/workout-sessions`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toCoachApiError(response);
  }

  const body = (await response.json()) as WorkoutSessionListResponse;

  return body.sessions;
}

/**
 * The body state of the user.
 */
export async function getBodyState(token: string): Promise<BodyStateResponse> {
  const response = await fetch(`${API_BASE_URL}/coach/body-state`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toCoachApiError(response);
  }

  return (await response.json()) as BodyStateResponse;
}

/**
 * The recommendations of the coach.
 */
export async function getRecommendations(
  token: string,
): Promise<CoachRecommendationResponse> {
  const response = await fetch(`${API_BASE_URL}/coach/recommendations`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toCoachApiError(response);
  }

  return (await response.json()) as CoachRecommendationResponse;
}
