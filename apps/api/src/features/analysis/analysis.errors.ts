import type { AnalysisErrorCode } from "@aivo/types";

/**
 * The error of the analysis feature.
 *
 * The code is public and stable, so the client can localize the message. The
 * message is never an internal error detail.
 */
export class AnalysisError extends Error {
  readonly code: AnalysisErrorCode;
  readonly status: number;

  constructor(code: AnalysisErrorCode, message: string, status: number) {
    super(message);
    this.name = "AnalysisError";
    this.code = code;
    this.status = status;
  }
}

/**
 * The errors of the analysis feature.
 *
 * Every error is created through a factory, so the status of an error is
 * never decided at the call site.
 */
export const analysisErrors = {
  invalidRequest(message: string): AnalysisError {
    return new AnalysisError("INVALID_REQUEST", message, 400);
  },
  noData(): AnalysisError {
    return new AnalysisError(
      "ANALYSIS_NO_DATA",
      "There is no data for this period yet.",
      404,
    );
  },
  internal(): AnalysisError {
    return new AnalysisError(
      "ANALYSIS_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  },
};
