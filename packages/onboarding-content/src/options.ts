import type {
  ActivityLevel,
  Equipment,
  FoodContext,
  Goal,
  NutritionStyle,
  SleepRange,
  TrainingExperience,
  TrainingTime,
  WorkoutLocation,
  WorkoutPreference,
} from "@aivo/types";

/**
 * The copy of the onboarding options.
 *
 * Every option explains itself in the user's own words. A bare label such as
 * "Sedentary" tells the user nothing about their own life, so each one carries
 * a short description of what it means in practice.
 */
export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
};

export const GOAL_OPTIONS: ChoiceOption<Goal>[] = [
  { value: "LOSE_FAT", label: "Lose fat" },
  { value: "BUILD_MUSCLE", label: "Build muscle" },
  { value: "IMPROVE_FITNESS", label: "Improve fitness" },
  { value: "MAINTAIN_HEALTH", label: "Maintain my health" },
  { value: "BUILD_HEALTHIER_HABITS", label: "Build healthier habits" },
];

export const UNIT_OPTIONS: ChoiceOption<"METRIC" | "IMPERIAL">[] = [
  { value: "METRIC", label: "Metric", description: "kg, cm, km" },
  { value: "IMPERIAL", label: "Imperial", description: "lb, ft/in, mi" },
];

export const PHYSIOLOGICAL_OPTIONS: ChoiceOption<"FEMALE" | "MALE">[] = [
  { value: "FEMALE", label: "Female" },
  { value: "MALE", label: "Male" },
];

export const ACTIVITY_OPTIONS: ChoiceOption<ActivityLevel>[] = [
  {
    value: "SEDENTARY",
    label: "Mostly sitting",
    description: "Desk work and little daily movement.",
  },
  {
    value: "LIGHTLY_ACTIVE",
    label: "Lightly active",
    description: "Some walking or standing during the day.",
  },
  {
    value: "ACTIVE",
    label: "Active",
    description: "Regular movement throughout most days.",
  },
  {
    value: "VERY_ACTIVE",
    label: "Very active",
    description: "Physical work or high daily activity.",
  },
];

export const EXPERIENCE_OPTIONS: ChoiceOption<TrainingExperience>[] = [
  { value: "BEGINNER", label: "I'm just starting" },
  { value: "OCCASIONAL", label: "I've trained occasionally" },
  { value: "REGULAR", label: "I train regularly" },
  { value: "EXPERIENCED", label: "I'm experienced" },
];

export const LOCATION_OPTIONS: ChoiceOption<WorkoutLocation>[] = [
  { value: "GYM", label: "Gym" },
  { value: "HOME", label: "Home" },
  { value: "OUTDOORS", label: "Outdoors" },
];

export const EQUIPMENT_OPTIONS: ChoiceOption<Equipment>[] = [
  { value: "FULL_GYM", label: "Full gym" },
  { value: "DUMBBELLS", label: "Dumbbells" },
  { value: "RESISTANCE_BANDS", label: "Resistance bands" },
  { value: "BODYWEIGHT", label: "Bodyweight only" },
  { value: "CARDIO_EQUIPMENT", label: "Cardio equipment" },
];

export const PREFERENCE_OPTIONS: ChoiceOption<WorkoutPreference>[] = [
  { value: "STRENGTH", label: "Strength training" },
  { value: "CARDIO", label: "Cardio" },
  { value: "WALKING", label: "Walking" },
  { value: "RUNNING", label: "Running" },
  { value: "MOBILITY", label: "Mobility" },
  { value: "MIXED", label: "Mixed" },
];

export const NUTRITION_OPTIONS: ChoiceOption<NutritionStyle>[] = [
  { value: "NO_PREFERENCE", label: "No specific preference" },
  { value: "BALANCED", label: "Balanced" },
  { value: "HIGH_PROTEIN", label: "High protein" },
  { value: "VEGETARIAN", label: "Vegetarian" },
  { value: "VEGAN", label: "Vegan" },
];

export const FOOD_CONTEXT_OPTIONS: ChoiceOption<FoodContext>[] = [
  { value: "MOSTLY_VIETNAMESE", label: "Mostly Vietnamese meals" },
  { value: "MIXED", label: "A mix of Vietnamese and international food" },
  { value: "COOK_MOST", label: "I cook most meals" },
  { value: "EAT_OUT", label: "I eat out often" },
];

export const SLEEP_OPTIONS: ChoiceOption<SleepRange>[] = [
  { value: "UNDER_5", label: "Less than 5 hours" },
  { value: "FIVE_TO_SIX", label: "5–6 hours" },
  { value: "SIX_TO_SEVEN", label: "6–7 hours" },
  { value: "SEVEN_TO_EIGHT", label: "7–8 hours" },
  { value: "OVER_8", label: "8+ hours" },
];

export const TRAINING_TIME_OPTIONS: ChoiceOption<TrainingTime>[] = [
  { value: "MORNING", label: "Morning" },
  { value: "MIDDAY", label: "Midday" },
  { value: "EVENING", label: "Evening" },
  { value: "VARIES", label: "It changes" },
];

export const DURATION_OPTIONS = [20, 30, 45, 60, 75] as const;

export const DAYS_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;
