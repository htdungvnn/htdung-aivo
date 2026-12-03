import type { OnboardingStep } from "@aivo/types";
import { z } from "zod";

/**
 * The onboarding steps, in the order they are presented.
 *
 * The order is shared so that the Web app, the Mobile app and the API agree
 * on what "step 4 of 12" means and on where a partially finished user
 * resumes.
 */
export const ONBOARDING_STEPS = [
  "WELCOME",
  "PRIMARY_GOAL",
  "BASIC_PROFILE",
  "BODY_PROFILE",
  "ACTIVITY_LEVEL",
  "TRAINING_EXPERIENCE",
  "WORKOUT_LOCATION",
  "WORKOUT_FREQUENCY",
  "NUTRITION_INTRO",
  "NUTRITION_STYLE",
  "LIFESTYLE",
  "REVIEW",
] as const satisfies readonly OnboardingStep[];

/**
 * The supported age range.
 *
 * These are product limits for the onboarding form, not clinical thresholds.
 */
export const MIN_AGE = 13;
export const MAX_AGE = 100;

/** The supported height range, in centimeters. */
export const MIN_HEIGHT_CM = 100;
export const MAX_HEIGHT_CM = 250;

/** The supported weight range, in kilograms. */
export const MIN_WEIGHT_KG = 30;
export const MAX_WEIGHT_KG = 300;

/** The supported workout durations, in minutes. */
export const WORKOUT_DURATION_OPTIONS = [20, 30, 45, 60, 75] as const;

/**
 * The goals a user can pursue.
 *
 * The schema is shared: the profile preferences accept exactly the goals the
 * onboarding accepts, so the two lists can never drift apart.
 */
export const goalSchema = z.enum([
  "LOSE_FAT",
  "BUILD_MUSCLE",
  "IMPROVE_FITNESS",
  "MAINTAIN_HEALTH",
  "BUILD_HEALTHIER_HABITS",
]);

const activityLevelSchema = z.enum([
  "SEDENTARY",
  "LIGHTLY_ACTIVE",
  "ACTIVE",
  "VERY_ACTIVE",
]);

const trainingExperienceSchema = z.enum([
  "BEGINNER",
  "OCCASIONAL",
  "REGULAR",
  "EXPERIENCED",
]);

const workoutLocationSchema = z.enum(["GYM", "HOME", "OUTDOORS"]);

const equipmentSchema = z.enum([
  "FULL_GYM",
  "DUMBBELLS",
  "RESISTANCE_BANDS",
  "BODYWEIGHT",
  "CARDIO_EQUIPMENT",
]);

const workoutPreferenceSchema = z.enum([
  "STRENGTH",
  "CARDIO",
  "WALKING",
  "RUNNING",
  "MOBILITY",
  "MIXED",
]);

const nutritionStyleSchema = z.enum([
  "NO_PREFERENCE",
  "BALANCED",
  "HIGH_PROTEIN",
  "VEGETARIAN",
  "VEGAN",
]);

const foodContextSchema = z.enum([
  "MOSTLY_VIETNAMESE",
  "MIXED",
  "COOK_MOST",
  "EAT_OUT",
]);

const dietaryRestrictionCategorySchema = z.enum([
  "ALLERGY",
  "DIETARY_RESTRICTION",
  "AVOIDED_FOOD",
]);

/** The unit systems a user can prefer. Shared with the profile validation. */
export const unitSystemSchema = z.enum(["METRIC", "IMPERIAL"]);

const physiologicalProfileSchema = z.enum(["FEMALE", "MALE"]);

const sleepRangeSchema = z.enum([
  "UNDER_5",
  "FIVE_TO_SIX",
  "SIX_TO_SEVEN",
  "SEVEN_TO_EIGHT",
  "OVER_8",
]);

const trainingTimeSchema = z.enum(["MORNING", "MIDDAY", "EVENING", "VARIES"]);

const onboardingStepSchema = z.enum(ONBOARDING_STEPS);

/** A bounded list of free text entries. */
const shortTextListSchema = z
  .array(z.string().trim().min(1).max(120))
  .max(20, "Too many entries");

/**
 * The onboarding profile.
 *
 * Every field is optional on the wire: the draft is saved step by step and the
 * required fields are checked when the user completes the onboarding.
 */
export const onboardingProfileSchema = z.object({
  primaryGoal: goalSchema.optional(),
  age: z.number().int().min(MIN_AGE).max(MAX_AGE).optional(),
  physiologicalProfile: physiologicalProfileSchema.optional(),
  units: unitSystemSchema.optional(),
  heightCm: z.number().min(MIN_HEIGHT_CM).max(MAX_HEIGHT_CM).optional(),
  weightKg: z.number().min(MIN_WEIGHT_KG).max(MAX_WEIGHT_KG).optional(),
  targetWeightKg: z.number().min(MIN_WEIGHT_KG).max(MAX_WEIGHT_KG).optional(),
  activityLevel: activityLevelSchema.optional(),
  trainingExperience: trainingExperienceSchema.optional(),
  workoutLocations: z.array(workoutLocationSchema).max(3).optional(),
  availableEquipment: z.array(equipmentSchema).max(5).optional(),
  workoutDaysPerWeek: z.number().int().min(1).max(7).optional(),
  workoutDurationMinutes: z
    .number()
    .refine(
      (value) =>
        (WORKOUT_DURATION_OPTIONS as readonly number[]).includes(value),
      {
        message: "Unsupported workout duration",
      },
    )
    .optional(),
  workoutPreferences: z.array(workoutPreferenceSchema).max(6).optional(),
  nutritionStyle: nutritionStyleSchema.optional(),
  foodContext: foodContextSchema.optional(),
  dietaryRestrictions: shortTextListSchema.optional(),
  dietaryRestrictionCategories: z
    .array(dietaryRestrictionCategorySchema)
    .max(3)
    .optional(),
  sleepRange: sleepRangeSchema.optional(),
  preferredTrainingTime: trainingTimeSchema.optional(),
});

/** The body of `PUT /onboarding`. */
export const onboardingDraftRequestSchema = z.object({
  currentStep: onboardingStepSchema.optional(),
  profile: onboardingProfileSchema,
});

/**
 * The fields that must be present before the onboarding can be completed.
 *
 * The target weight is deliberately absent: the user may not have one, and the
 * onboarding must not force them to invent one.
 */
export const REQUIRED_PROFILE_FIELDS = [
  "primaryGoal",
  "units",
  "age",
  "physiologicalProfile",
  "heightCm",
  "weightKg",
  "activityLevel",
  "trainingExperience",
  "workoutDaysPerWeek",
] as const;

/**
 * Check whether a profile contains everything the plan generation needs.
 *
 * @returns The names of the missing fields.
 */
export function missingRequiredFields(
  profile: z.infer<typeof onboardingProfileSchema>,
): string[] {
  return REQUIRED_PROFILE_FIELDS.filter((field) => {
    const value = profile[field];
    return value === undefined || value === null;
  });
}

/**
 * The fields the plan needs to include nutrition targets.
 *
 * The energy estimate (Mifflin-St Jeor) needs the age and the physiological
 * profile, so they are required like the other answers. The alias is kept for
 * callers that name the nutrition requirement explicitly.
 */
export const REQUIRED_PROFILE_FIELDS_WITH_NUTRITION = REQUIRED_PROFILE_FIELDS;

export type OnboardingProfileInput = z.infer<typeof onboardingProfileSchema>;
export type OnboardingDraftRequestInput = z.infer<
  typeof onboardingDraftRequestSchema
>;
