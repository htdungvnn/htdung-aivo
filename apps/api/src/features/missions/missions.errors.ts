import type { MissionsErrorCode } from "@aivo/types";

/**
 * The error of the daily missions feature.
 *
 * The code is public and stable, so the client can localize the message. The
 * message is never an internal error detail.
 */
export class MissionsError extends Error {
  readonly code: MissionsErrorCode;
  readonly status: number;

  constructor(code: MissionsErrorCode, message: string, status: number) {
    super(message);
    this.name = "MissionsError";
    this.code = code;
    this.status = status;
  }
}

/**
 * The errors of the daily missions feature.
 *
 * Every error is created through a factory, so the status of an error is
 * never decided at the call site.
 */
export const missionsErrors = {
  invalidRequest(message: string): MissionsError {
    return new MissionsError("INVALID_REQUEST", message, 400);
  },
  missionNotFound(): MissionsError {
    return new MissionsError(
      "MISSION_NOT_FOUND",
      "This mission does not exist.",
      404,
    );
  },
  missionAlreadyCompleted(): MissionsError {
    return new MissionsError(
      "MISSION_ALREADY_COMPLETED",
      "This mission is already completed.",
      409,
    );
  },
  internal(): MissionsError {
    return new MissionsError(
      "MISSIONS_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  },
};
