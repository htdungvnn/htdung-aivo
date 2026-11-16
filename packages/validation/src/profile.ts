import type { ProfileErrorCode } from "@aivo/types";
import { z } from "zod";

import { MAX_WEIGHT_KG, MIN_WEIGHT_KG } from "./onboarding";

/**
 * The validation of the profile preferences.
 *
 * The preferences of the profile are the goal, the target weight and the
 * unit system. The values are the ones the onboarding already accepts, so a
 * profile answer can never hold something the onboarding would have refused.
 */

const profileGoalSchema = z.enum([
  "LOSE_FAT",
  "BUILD_MUSCLE",
  "IMPROVE_FITNESS",
  "MAINTAIN_HEALTH",
  "BUILD_HEALTHIER_HABITS",
]);

const profileUnitSystemSchema = z.enum(["METRIC", "IMPERIAL"]);

/**
 * The body of `PUT /profile/preferences`.
 *
 * Every field is optional: a client only sends what the user changed, so a
 * client that never touches the target weight never erases it.
 */
export const profilePreferencesSchema = z
  .object({
    primaryGoal: profileGoalSchema.optional(),
    targetWeightKg: z.number().min(MIN_WEIGHT_KG).max(MAX_WEIGHT_KG).optional(),
    units: profileUnitSystemSchema.optional(),
  })
  .refine(
    (value) =>
      value.primaryGoal !== undefined ||
      value.targetWeightKg !== undefined ||
      value.units !== undefined,
    { message: "No preference was sent." },
  );

/**
 * The errors of the profile feature.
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

export type ProfilePreferencesInput = z.infer<typeof profilePreferencesSchema>;
