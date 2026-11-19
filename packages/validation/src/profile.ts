import type { ProfileErrorCode } from "@aivo/types";
import { z } from "zod";

import {
  MAX_AGE,
  MAX_HEIGHT_CM,
  MAX_WEIGHT_KG,
  MIN_AGE,
  MIN_HEIGHT_CM,
  MIN_WEIGHT_KG,
} from "./onboarding";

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
 * The body of `PUT /profile/body`.
 *
 * The four inputs of the energy model, with the ranges the onboarding
 * accepts, so a value the onboarding would refuse can never reach the plan.
 * The four are sent together: a target computed from three of them would be
 * a guess.
 */
export const profileBodySchema = z.object({
  age: z.number().int().min(MIN_AGE).max(MAX_AGE),
  physiologicalProfile: z.enum(["FEMALE", "MALE"]),
  heightCm: z.number().min(MIN_HEIGHT_CM).max(MAX_HEIGHT_CM),
  weightKg: z.number().min(MIN_WEIGHT_KG).max(MAX_WEIGHT_KG),
});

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
export type ProfileBodySchemaInput = z.infer<typeof profileBodySchema>;
