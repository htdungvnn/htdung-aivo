import type { WeeklyReportErrorCode } from "@aivo/types";

/**
 * The error of the weekly report feature.
 *
 * The code is public and stable, so the client can localize the message. The
 * message is never an internal error detail.
 */
export class WeeklyReportError extends Error {
  readonly code: WeeklyReportErrorCode;
  readonly status: number;

  constructor(code: WeeklyReportErrorCode, message: string, status: number) {
    super(message);
    this.name = "WeeklyReportError";
    this.code = code;
    this.status = status;
  }
}

/**
 * The errors of the weekly report feature.
 *
 * Every error is created through a factory, so the status of an error is
 * never decided at the call site.
 */
export const weeklyReportErrors = {
  invalidRequest(message: string): WeeklyReportError {
    return new WeeklyReportError("INVALID_REQUEST", message, 400);
  },
  reportNotFound(): WeeklyReportError {
    return new WeeklyReportError(
      "REPORT_NOT_FOUND",
      "This weekly report does not exist.",
      404,
    );
  },
  internal(): WeeklyReportError {
    return new WeeklyReportError(
      "REPORT_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  },
};
