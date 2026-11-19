/**
 * Shared profile contracts for AIVO.
 *
 * The profile of a user is the set of preferences that follow them across
 * their devices: the goal they train for, the weight they aim for and the
 * unit system they think in. The server owns them, so the Web app and the
 * Mobile app always show the same thing.
 */

/** The unit system the user measures in. */
export type ProfileUnitSystem = "METRIC" | "IMPERIAL";

/**
 * The server-backed preferences of the profile.
 *
 * Every field is optional in a request: a client only sends what the user
 * changed, so a client that never touches the units never erases them.
 */
export type ProfilePreferences = {
  /** The main goal of the user. */
  primaryGoal?: ProfileGoal;
  /** The weight the user aims for, in kilograms. */
  targetWeightKg?: number;
  /** The unit system the user measures in. */
  units?: ProfileUnitSystem;
};

/** The goal of the user. */
export type ProfileGoal =
  | "LOSE_FAT"
  | "BUILD_MUSCLE"
  | "IMPROVE_FITNESS"
  | "MAINTAIN_HEALTH"
  | "BUILD_HEALTHIER_HABITS";

/**
 * The preferences of the profile, as the server stores them.
 *
 * The response carries the whole picture so that a screen never has to merge
 * a partial answer with a cached one.
 */
export type ProfilePreferencesResponse = {
  /** The main goal of the user, or `null` when it was never answered. */
  primaryGoal: ProfileGoal | null;
  /** The weight the user aims for, in kilograms. */
  targetWeightKg: number | null;
  /** The unit system the user measures in. */
  units: ProfileUnitSystem;
  /** True when the user has finished the onboarding. */
  onboardingCompleted: boolean;
};

/** The physiological profile the energy model reads. */
export type ProfilePhysiologicalProfile = "FEMALE" | "MALE";

/**
 * The body of `PUT /profile/body`.
 *
 * The four values the energy model needs, always in the stored units
 * (centimeters, kilograms). A client converts an imperial input before it
 * sends it, with `measurementField` of `@aivo/units`.
 */
export type ProfileBodyInput = {
  age: number;
  physiologicalProfile: ProfilePhysiologicalProfile;
  heightCm: number;
  weightKg: number;
};

/** The daily nutrition target of the plan, as the body produces it. */
export type ProfileNutritionTarget = {
  dailyCalories: number;
  proteinGrams: number;
  fatGrams: number;
  carbohydrateGrams: number;
};

/**
 * The response of `GET` and `PUT /profile/body`.
 *
 * A value is `null` when the user never answered it. The nutrition target is
 * the one the plan uses now, so the screen shows the effect of a change.
 */
export type ProfileBodyResponse = {
  age: number | null;
  physiologicalProfile: ProfilePhysiologicalProfile | null;
  heightCm: number | null;
  weightKg: number | null;
  units: ProfileUnitSystem;
  /** The daily target of the plan, `null` while an input is missing. */
  nutrition: ProfileNutritionTarget | null;
  /** True when the user has a plan whose target follows the body. */
  hasPlan: boolean;
};

/**
 * Stable, public profile error codes.
 *
 * These are safe to expose to clients. Internal failures must always map to
 * `PROFILE_INTERNAL_ERROR` instead of leaking implementation details.
 */
export type ProfileErrorCode =
  | "INVALID_REQUEST"
  | "PROFILE_NOT_FOUND"
  | "PROFILE_INTERNAL_ERROR";
