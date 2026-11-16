import type { ProfileErrorCode } from "@aivo/types";

/**
 * The errors of the profile feature.
 *
 * The profile owns the preferences that follow a user across their devices.
 * The feature never calculates a metric and never exposes an internal
 * failure: an unexpected error is reported as `PROFILE_INTERNAL_ERROR`.
 */
export class ProfileError extends Error {
  readonly code: ProfileErrorCode;
  readonly status: number;

  constructor(code: ProfileErrorCode, message: string, status: number) {
    super(message);
    this.name = "ProfileError";
    this.code = code;
    this.status = status;
  }
}

/**
 * The errors of the profile feature, as ready-made instances.
 */
export const profileErrors = {
  notFound: (message = "Your profile could not be found.") =>
    new ProfileError("PROFILE_NOT_FOUND", message, 404),
  invalidRequest: (message = "Some of your answers are not valid.") =>
    new ProfileError("INVALID_REQUEST", message, 400),
};
