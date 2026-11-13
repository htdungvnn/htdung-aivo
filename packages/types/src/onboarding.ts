/**
 * Shared onboarding contracts for AIVO.
 *
 * These types are the stable cross-application surface for the onboarding
 * feature. The API owns the authoritative state; the clients only render and
 * submit it.
 */

/** The primary goal the user is onboarding for. */
export type Goal =
  | "LOSE_FAT"
  | "BUILD_MUSCLE"
  | "IMPROVE_FITNESS"
  | "MAINTAIN_HEALTH"
  | "BUILD_HEALTHIER_HABITS";

/** How active a normal day is for the user. */
export type ActivityLevel = "SEDENTARY" | "LIGHTLY_ACTIVE" | "ACTIVE" | "VERY_ACTIVE";

/** How experienced the user is with training. */
export type TrainingExperience = "BEGINNER" | "OCCASIONAL" | "REGULAR" | "EXPERIENCED";

/** Where the user usually wants to train. */
export type WorkoutLocation = "GYM" | "HOME" | "OUTDOORS";

/** The equipment the user can train with. */
export type Equipment =
  | "FULL_GYM"
  | "DUMBBELLS"
  | "RESISTANCE_BANDS"
  | "BODYWEIGHT"
  | "CARDIO_EQUIPMENT";

/** The kind of training the user enjoys. */
export type WorkoutPreference =
  | "STRENGTH"
  | "CARDIO"
  | "WALKING"
  | "RUNNING"
  | "MOBILITY"
  | "MIXED";

/** How the user prefers to eat. */
export type NutritionStyle =
  | "NO_PREFERENCE"
  | "BALANCED"
  | "HIGH_PROTEIN"
  | "VEGETARIAN"
  | "VEGAN";

/** What eating normally looks like for the user. */
export type FoodContext = "MOSTLY_VIETNAMESE" | "MIXED" | "COOK_MOST" | "EAT_OUT";

/** The kind of restriction the user reported. */
export type DietaryRestrictionCategory = "ALLERGY" | "DIETARY_RESTRICTION" | "AVOIDED_FOOD";

/** The unit system the user measures in. */
export type UnitSystem = "METRIC" | "IMPERIAL";

/**
 * The physiological profile used for the energy calculation.
 *
 * This is a calculation input only. It never identifies the user and never
 * influences unrelated product content.
 */
export type PhysiologicalProfile = "FEMALE" | "MALE";

/** How much the user usually sleeps. */
export type SleepRange = "UNDER_5" | "FIVE_TO_SIX" | "SIX_TO_SEVEN" | "SEVEN_TO_EIGHT" | "OVER_8";

/** When training usually fits in the user's day. */
export type TrainingTime = "MORNING" | "MIDDAY" | "EVENING" | "VARIES";

/** The steps of the onboarding flow, in the order they are presented. */
export type OnboardingStep =
  | "WELCOME"
  | "PRIMARY_GOAL"
  | "BASIC_PROFILE"
  | "BODY_PROFILE"
  | "ACTIVITY_LEVEL"
  | "TRAINING_EXPERIENCE"
  | "WORKOUT_LOCATION"
  | "WORKOUT_FREQUENCY"
  | "NUTRITION_INTRO"
  | "NUTRITION_STYLE"
  | "LIFESTYLE"
  | "REVIEW";

/** The lifecycle of the onboarding for a user. */
export type OnboardingStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

/**
 * The normalized onboarding profile.
 *
 * Measurements are always stored in metric units, regardless of the unit
 * system the user picked. The client converts on the way in and on the way
 * out.
 */
export type OnboardingProfile = {
  primaryGoal?: Goal;
  age?: number;
  physiologicalProfile?: PhysiologicalProfile;
  units?: UnitSystem;
  heightCm?: number;
  weightKg?: number;
  targetWeightKg?: number;
  activityLevel?: ActivityLevel;
  trainingExperience?: TrainingExperience;
  workoutLocations?: WorkoutLocation[];
  availableEquipment?: Equipment[];
  workoutDaysPerWeek?: number;
  workoutDurationMinutes?: number;
  workoutPreferences?: WorkoutPreference[];
  nutritionStyle?: NutritionStyle;
  foodContext?: FoodContext;
  dietaryRestrictions?: string[];
  dietaryRestrictionCategories?: DietaryRestrictionCategory[];
  sleepRange?: SleepRange;
  preferredTrainingTime?: TrainingTime;
};

/** The onboarding profile together with the answers that are not stored. */
export type OnboardingDraft = OnboardingProfile;

/** The server response for the onboarding state of a user. */
export type OnboardingStateResponse = {
  status: OnboardingStatus;
  currentStep: OnboardingStep;
  profile: OnboardingProfile;
  completedAt: string | null;
  /**
   * True when the user chose to continue the onboarding later.
   *
   * The answers stay saved, so the user can resume the flow at any time.
   */
  dismissed: boolean;
};

/** The request body of `PUT /onboarding`. */
export type OnboardingDraftRequest = {
  currentStep?: OnboardingStep;
  profile: OnboardingProfile;
};

/** The nutrition part of the initial plan. */
export type PlanNutrition = {
  dailyCalories: number;
  proteinGrams: number;
  fatGrams: number;
  carbohydrateGrams: number;
};

/** The training part of the initial plan. */
export type PlanTraining = {
  daysPerWeek: number;
  sessionMinutes: number;
  focus: WorkoutPreference[];
  weeklySplit: string[];
};

/** The movement part of the initial plan. */
export type PlanMovement = {
  dailySteps: number;
};

/** The initial plan generated from the onboarding profile. */
export type InitialPlan = {
  goal: Goal;
  nutrition: PlanNutrition | null;
  training: PlanTraining;
  movement: PlanMovement;
  generatedAt: string;
};

/** The summary of the initial plan returned to the clients. */
export type PlanSummary = {
  goal: Goal;
  workoutsPerWeek: number;
  averageSessionMinutes: number;
  dailySteps: number;
  nutrition: PlanNutrition | null;
  createdAt: string;
};

/** The response of `POST /onboarding/complete`. */
export type OnboardingCompleteResponse = {
  status: OnboardingStatus;
  plan: PlanSummary;
};

/**
 * Stable, public onboarding error codes.
 *
 * These are safe to expose to clients. Internal failures must always map to
 * `ONBOARDING_INTERNAL_ERROR` instead of leaking implementation details.
 */
export type OnboardingErrorCode =
  | "INVALID_REQUEST"
  | "ONBOARDING_INCOMPLETE"
  | "ONBOARDING_ALREADY_COMPLETED"
  | "PLAN_GENERATION_FAILED"
  | "ONBOARDING_INTERNAL_ERROR";
