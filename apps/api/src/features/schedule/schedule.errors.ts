import type { ScheduleErrorCode } from "@aivo/types";

/**
 * The error of the schedule feature.
 *
 * The code is public and stable, so the client can localize the message. The
 * message is never an internal error detail.
 */
export class ScheduleError extends Error {
  readonly code: ScheduleErrorCode;
  readonly status: number;

  constructor(code: ScheduleErrorCode, message: string, status: number) {
    super(message);
    this.name = "ScheduleError";
    this.code = code;
    this.status = status;
  }
}

/**
 * The errors of the schedule feature.
 *
 * Every error is created through a factory, so the status of an error is
 * never decided at the call site.
 */
export const scheduleErrors = {
  invalidRequest(message: string): ScheduleError {
    return new ScheduleError("INVALID_REQUEST", message, 400);
  },
  itemNotFound(): ScheduleError {
    return new ScheduleError(
      "SCHEDULE_ITEM_NOT_FOUND",
      "This activity does not exist.",
      404,
    );
  },
  conflict(message: string): ScheduleError {
    return new ScheduleError("SCHEDULE_CONFLICT", message, 409);
  },
  locked(): ScheduleError {
    return new ScheduleError(
      "SCHEDULE_LOCKED",
      "This activity is locked and cannot be changed.",
      409,
    );
  },
  alreadyCompleted(): ScheduleError {
    return new ScheduleError(
      "SCHEDULE_ITEM_ALREADY_COMPLETED",
      "This activity is already completed.",
      409,
    );
  },
  internal(): ScheduleError {
    return new ScheduleError(
      "SCHEDULE_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  },
};
