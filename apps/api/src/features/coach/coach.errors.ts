import type { CoachErrorCode } from "@aivo/types";

/**
 * The error of the coach feature.
 *
 * The code is public and stable, so the client can localize the message. The
 * message is never an internal error detail.
 */
export class CoachError extends Error {
  readonly code: CoachErrorCode;
  readonly status: number;

  constructor(code: CoachErrorCode, message: string, status: number) {
    super(message);
    this.name = "CoachError";
    this.code = code;
    this.status = status;
  }
}

/**
 * The errors of the coach feature.
 *
 * Every error is created through a factory, so the status of an error is
 * never decided at the call site.
 */
export const coachErrors = {
  invalidRequest(message: string): CoachError {
    return new CoachError("INVALID_REQUEST", message, 400);
  },
  sessionNotFound(): CoachError {
    return new CoachError(
      "COACH_SESSION_NOT_FOUND",
      "The workout session was not found.",
      404,
    );
  },
  exerciseNotFound(): CoachError {
    return new CoachError(
      "COACH_EXERCISE_NOT_FOUND",
      "The exercise was not found.",
      404,
    );
  },
  metricsOutOfRange(message: string): CoachError {
    return new CoachError("COACH_METRICS_OUT_OF_RANGE", message, 400);
  },
  noPlan(): CoachError {
    return new CoachError(
      "COACH_NO_PLAN",
      "There is no workout plan for you yet.",
      404,
    );
  },
  aiUnavailable(): CoachError {
    return new CoachError(
      "COACH_AI_UNAVAILABLE",
      "The coach could not be reached. Please try again.",
      503,
    );
  },
  conversationNotFound(): CoachError {
    return new CoachError(
      "COACH_CONVERSATION_NOT_FOUND",
      "The conversation was not found.",
      404,
    );
  },
  messageTooLong(): CoachError {
    return new CoachError(
      "COACH_MESSAGE_TOO_LONG",
      "The message is too long.",
      400,
    );
  },
  rateLimited(): CoachError {
    return new CoachError(
      "COACH_RATE_LIMITED",
      "You are sending questions too quickly. Please wait a moment.",
      429,
    );
  },
  internal(): CoachError {
    return new CoachError(
      "COACH_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  },
};
