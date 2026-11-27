import type {
  BodyStateResponse,
  CoachChatMessage,
  CoachChatResponse,
  CoachConversation,
  CoachConversationListResponse,
  CoachConversationResponse,
  CoachRecommendationResponse,
  ExerciseGuideContent,
  ExerciseGuideResponse,
  ExerciseId,
  WorkoutSession,
  WorkoutSessionListResponse,
} from "@aivo/types";

import { boundedFetch } from "@/features/api/bounded-fetch";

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
  const response = await boundedFetch("/coach/workout-sessions", {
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
  const response = await boundedFetch("/coach/workout-sessions", {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toCoachApiError(response);
  }

  const body = (await response.json()) as WorkoutSessionListResponse;

  return body.sessions;
}

/**
 * One workout session of the user.
 *
 * The identifier is the one the device generated: the server looks the
 * session up by that identifier, so the list and the detail speak about the
 * same session.
 */
export async function getWorkoutSession(
  token: string,
  sessionId: string,
): Promise<WorkoutSession> {
  const response = await boundedFetch(
    `/coach/workout-sessions/${encodeURIComponent(sessionId)}`,
    { headers: { authorization: `Bearer ${token}` } },
  );

  if (!response.ok) {
    throw await toCoachApiError(response);
  }

  return (await response.json()) as WorkoutSession;
}

/**
 * The body state of the user.
 */
export async function getBodyState(token: string): Promise<BodyStateResponse> {
  const response = await boundedFetch("/coach/body-state", {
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
  const response = await boundedFetch("/coach/recommendations", {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toCoachApiError(response);
  }

  return (await response.json()) as CoachRecommendationResponse;
}

/**
 * The conversations of the user with the coach.
 */
export async function listConversations(
  token: string,
): Promise<CoachConversation[]> {
  const response = await boundedFetch("/coach/chat/conversations", {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw await toCoachApiError(response);
  }

  const body = (await response.json()) as CoachConversationListResponse;

  return body.conversations;
}

/**
 * One conversation of the user, with its messages.
 */
export async function getConversation(
  token: string,
  conversationId: string,
): Promise<CoachConversationResponse> {
  const response = await boundedFetch(
    `/coach/chat/conversations/${encodeURIComponent(conversationId)}`,
    { headers: { authorization: `Bearer ${token}` } },
  );

  if (!response.ok) {
    throw await toCoachApiError(response);
  }

  return (await response.json()) as CoachConversationResponse;
}

/**
 * Ask the coach a question.
 *
 * The conversation is absent when the user starts a new one, so the server
 * creates it and returns its identifier.
 */
export async function askCoach(
  token: string,
  input: {
    message: string;
    conversationId?: string;
    locale: "vi" | "en";
  },
): Promise<CoachChatResponse> {
  const response = await boundedFetch("/coach/chat", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      message: input.message,
      ...(input.conversationId ? { conversationId: input.conversationId } : {}),
      locale: input.locale,
    }),
  });

  if (!response.ok) {
    throw await toCoachApiError(response);
  }

  return (await response.json()) as CoachChatResponse;
}

/**
 * The guide of one exercise.
 *
 * The guide is an asset of the product, so it is the same for every user. The
 * server returns the keys of the sentences and the numbers they are based on,
 * and the client writes the words in the language of the reader.
 */
export async function getExerciseGuide(
  token: string,
  exerciseId: ExerciseId,
): Promise<ExerciseGuideContent> {
  const response = await boundedFetch(
    `/coach/exercises/${encodeURIComponent(exerciseId)}/guide`,
    { headers: { authorization: `Bearer ${token}` } },
  );

  if (!response.ok) {
    throw await toCoachApiError(response);
  }

  const body = (await response.json()) as ExerciseGuideResponse;

  return body.guide;
}

/**
 * The messages of a conversation, oldest first.
 */
export function sortMessages(
  messages: readonly CoachChatMessage[],
): CoachChatMessage[] {
  return [...messages].sort((left, right) =>
    left.createdAt.localeCompare(right.createdAt),
  );
}
