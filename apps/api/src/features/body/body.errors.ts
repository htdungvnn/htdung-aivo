import type { BodyErrorCode } from "@aivo/types";

/**
 * The errors of the body feature.
 *
 * The body feature stores the measurements of the user. It never calculates a
 * metric: that is the job of the analysis feature and of the deterministic
 * engine.
 */
export class BodyError extends Error {
  readonly code: BodyErrorCode;
  readonly status: number;

  constructor(code: BodyErrorCode, message: string, status: number) {
    super(message);
    this.name = "BodyError";
    this.code = code;
    this.status = status;
  }
}
