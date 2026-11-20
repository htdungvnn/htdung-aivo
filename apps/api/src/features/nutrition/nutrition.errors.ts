import type { NutritionErrorCode } from "@aivo/types";

/**
 * A domain error that is safe to map onto a public API response.
 *
 * The `code` is part of the stable public contract; the message is written for
 * end users and must never contain internal details.
 */
export class NutritionError extends Error {
  readonly code: NutritionErrorCode;
  readonly status: number;

  constructor(code: NutritionErrorCode, message: string, status = 400) {
    super(message);
    this.name = "NutritionError";
    this.code = code;
    this.status = status;
  }
}

export const nutritionErrors = {
  invalidRequest: (message = "The nutrition request is invalid.") =>
    new NutritionError("INVALID_REQUEST", message, 400),
  scanFailed: (message = "We couldn't confidently identify this meal.") =>
    new NutritionError("NUTRITION_SCAN_FAILED", message, 502),
  imageTooLarge: (
    message = "That photo is too large. Please try a smaller one.",
  ) => new NutritionError("NUTRITION_IMAGE_TOO_LARGE", message, 413),
  imageUnsupported: (message = "That photo format isn't supported.") =>
    new NutritionError("NUTRITION_IMAGE_UNSUPPORTED", message, 415),
  scanNotFound: (message = "That scan no longer exists.") =>
    new NutritionError("NUTRITION_SCAN_NOT_FOUND", message, 404),
  mealNotFound: (message = "That meal no longer exists.") =>
    new NutritionError("NUTRITION_MEAL_NOT_FOUND", message, 404),
  photoNotFound: (message = "That photo no longer exists.") =>
    new NutritionError("NUTRITION_PHOTO_NOT_FOUND", message, 404),
  planNotFound: (message = "That meal plan no longer exists.") =>
    new NutritionError("NUTRITION_PLAN_NOT_FOUND", message, 404),
  planInfeasible: (message = "Some preferences conflict with each other.") =>
    new NutritionError("NUTRITION_PLAN_INFEASIBLE", message, 422),
  noTarget: (message = "AIVO doesn't have a nutrition target for you yet.") =>
    new NutritionError("NUTRITION_NO_TARGET", message, 409),
  internal: (message = "Something went wrong. Please try again.") =>
    new NutritionError("NUTRITION_INTERNAL_ERROR", message, 500),
} as const;
