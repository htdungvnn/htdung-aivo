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

import type { Locale } from "@aivo/i18n";

/**
 * The copy of the onboarding options.
 *
 * Every option explains itself in the user's own words. A bare label such as
 * "Sedentary" tells the user nothing about their own life, so each one carries
 * a short description of what it means in practice.
 *
 * Every option exists in Vietnamese and in English. The Vietnamese wording is
 * the original one; the English wording is the translation, not the other way
 * around, because Vietnamese is the default language of AIVO.
 */
export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
};

const GOAL_OPTIONS_VI: ChoiceOption<Goal>[] = [
  { value: "LOSE_FAT", label: "Giảm mỡ" },
  { value: "BUILD_MUSCLE", label: "Tăng cơ" },
  { value: "IMPROVE_FITNESS", label: "Cải thiện thể lực" },
  { value: "MAINTAIN_HEALTH", label: "Duy trì sức khỏe" },
  { value: "BUILD_HEALTHIER_HABITS", label: "Xây dựng thói quen lành mạnh hơn" },
];

const GOAL_OPTIONS_EN: ChoiceOption<Goal>[] = [
  { value: "LOSE_FAT", label: "Lose fat" },
  { value: "BUILD_MUSCLE", label: "Build muscle" },
  { value: "IMPROVE_FITNESS", label: "Improve fitness" },
  { value: "MAINTAIN_HEALTH", label: "Maintain my health" },
  { value: "BUILD_HEALTHIER_HABITS", label: "Build healthier habits" },
];

const UNIT_OPTIONS_VI: ChoiceOption<"METRIC" | "IMPERIAL">[] = [
  { value: "METRIC", label: "Hệ mét", description: "kg, cm, km" },
  { value: "IMPERIAL", label: "Hệ Anh", description: "lb, ft/in, mi" },
];

const UNIT_OPTIONS_EN: ChoiceOption<"METRIC" | "IMPERIAL">[] = [
  { value: "METRIC", label: "Metric", description: "kg, cm, km" },
  { value: "IMPERIAL", label: "Imperial", description: "lb, ft/in, mi" },
];

const PHYSIOLOGICAL_OPTIONS_VI: ChoiceOption<"FEMALE" | "MALE">[] = [
  { value: "FEMALE", label: "Nữ" },
  { value: "MALE", label: "Nam" },
];

const PHYSIOLOGICAL_OPTIONS_EN: ChoiceOption<"FEMALE" | "MALE">[] = [
  { value: "FEMALE", label: "Female" },
  { value: "MALE", label: "Male" },
];

const ACTIVITY_OPTIONS_VI: ChoiceOption<ActivityLevel>[] = [
  {
    value: "SEDENTARY",
    label: "Ngồi làm việc nhiều",
    description: "Công việc văn phòng và ít vận động trong ngày.",
  },
  {
    value: "LIGHTLY_ACTIVE",
    label: "Hoạt động nhẹ",
    description: "Có đi bộ hoặc đứng trong suốt ngày.",
  },
  {
    value: "ACTIVE",
    label: "Hoạt động nhiều",
    description: "Vận động đều đặn trong phần lớn các ngày.",
  },
  {
    value: "VERY_ACTIVE",
    label: "Rất hoạt động",
    description: "Công việc nặng hoặc mức vận động cao mỗi ngày.",
  },
];

const ACTIVITY_OPTIONS_EN: ChoiceOption<ActivityLevel>[] = [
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

const EXPERIENCE_OPTIONS_VI: ChoiceOption<TrainingExperience>[] = [
  { value: "BEGINNER", label: "Tôi mới bắt đầu" },
  { value: "OCCASIONAL", label: "Tôi tập thỉnh thoảng" },
  { value: "REGULAR", label: "Tôi tập đều đặn" },
  { value: "EXPERIENCED", label: "Tôi có kinh nghiệm" },
];

const EXPERIENCE_OPTIONS_EN: ChoiceOption<TrainingExperience>[] = [
  { value: "BEGINNER", label: "I'm just starting" },
  { value: "OCCASIONAL", label: "I've trained occasionally" },
  { value: "REGULAR", label: "I train regularly" },
  { value: "EXPERIENCED", label: "I'm experienced" },
];

const LOCATION_OPTIONS_VI: ChoiceOption<WorkoutLocation>[] = [
  { value: "GYM", label: "Phòng tập" },
  { value: "HOME", label: "Tại nhà" },
  { value: "OUTDOORS", label: "Ngoài trời" },
];

const LOCATION_OPTIONS_EN: ChoiceOption<WorkoutLocation>[] = [
  { value: "GYM", label: "Gym" },
  { value: "HOME", label: "Home" },
  { value: "OUTDOORS", label: "Outdoors" },
];

const EQUIPMENT_OPTIONS_VI: ChoiceOption<Equipment>[] = [
  { value: "FULL_GYM", label: "Phòng tập đầy đủ" },
  { value: "DUMBBELLS", label: "Tạ" },
  { value: "RESISTANCE_BANDS", label: "Dây kháng lực" },
  { value: "BODYWEIGHT", label: "Chỉ dùng trọng lượng cơ thể" },
  { value: "CARDIO_EQUIPMENT", label: "Dụng cụ cardio" },
];

const EQUIPMENT_OPTIONS_EN: ChoiceOption<Equipment>[] = [
  { value: "FULL_GYM", label: "Full gym" },
  { value: "DUMBBELLS", label: "Dumbbells" },
  { value: "RESISTANCE_BANDS", label: "Resistance bands" },
  { value: "BODYWEIGHT", label: "Bodyweight only" },
  { value: "CARDIO_EQUIPMENT", label: "Cardio equipment" },
];

const PREFERENCE_OPTIONS_VI: ChoiceOption<WorkoutPreference>[] = [
  { value: "STRENGTH", label: "Tập sức mạnh" },
  { value: "CARDIO", label: "Cardio" },
  { value: "WALKING", label: "Đi bộ" },
  { value: "RUNNING", label: "Chạy bộ" },
  { value: "MOBILITY", label: "Mobility" },
  { value: "MIXED", label: "Kết hợp" },
];

const PREFERENCE_OPTIONS_EN: ChoiceOption<WorkoutPreference>[] = [
  { value: "STRENGTH", label: "Strength training" },
  { value: "CARDIO", label: "Cardio" },
  { value: "WALKING", label: "Walking" },
  { value: "RUNNING", label: "Running" },
  { value: "MOBILITY", label: "Mobility" },
  { value: "MIXED", label: "Mixed" },
];

const NUTRITION_OPTIONS_VI: ChoiceOption<NutritionStyle>[] = [
  { value: "NO_PREFERENCE", label: "Không có sở thích cụ thể" },
  { value: "BALANCED", label: "Cân bằng" },
  { value: "HIGH_PROTEIN", label: "Giàu đạm" },
  { value: "VEGETARIAN", label: "Ăn chay" },
  { value: "VEGAN", label: "Thuần chay" },
];

const NUTRITION_OPTIONS_EN: ChoiceOption<NutritionStyle>[] = [
  { value: "NO_PREFERENCE", label: "No specific preference" },
  { value: "BALANCED", label: "Balanced" },
  { value: "HIGH_PROTEIN", label: "High protein" },
  { value: "VEGETARIAN", label: "Vegetarian" },
  { value: "VEGAN", label: "Vegan" },
];

const FOOD_CONTEXT_OPTIONS_VI: ChoiceOption<FoodContext>[] = [
  { value: "MOSTLY_VIETNAMESE", label: "Chủ yếu món Việt" },
  { value: "MIXED", label: "Kết hợp món Việt và món quốc tế" },
  { value: "COOK_MOST", label: "Tôi tự nấu phần lớn bữa ăn" },
  { value: "EAT_OUT", label: "Tôi ăn ngoài khá thường xuyên" },
];

const FOOD_CONTEXT_OPTIONS_EN: ChoiceOption<FoodContext>[] = [
  { value: "MOSTLY_VIETNAMESE", label: "Mostly Vietnamese meals" },
  { value: "MIXED", label: "A mix of Vietnamese and international food" },
  { value: "COOK_MOST", label: "I cook most meals" },
  { value: "EAT_OUT", label: "I eat out often" },
];

const SLEEP_OPTIONS_VI: ChoiceOption<SleepRange>[] = [
  { value: "UNDER_5", label: "Dưới 5 giờ" },
  { value: "FIVE_TO_SIX", label: "5–6 giờ" },
  { value: "SIX_TO_SEVEN", label: "6–7 giờ" },
  { value: "SEVEN_TO_EIGHT", label: "7–8 giờ" },
  { value: "OVER_8", label: "Trên 8 giờ" },
];

const SLEEP_OPTIONS_EN: ChoiceOption<SleepRange>[] = [
  { value: "UNDER_5", label: "Less than 5 hours" },
  { value: "FIVE_TO_SIX", label: "5–6 hours" },
  { value: "SIX_TO_SEVEN", label: "6–7 hours" },
  { value: "SEVEN_TO_EIGHT", label: "7–8 hours" },
  { value: "OVER_8", label: "8+ hours" },
];

const TRAINING_TIME_OPTIONS_VI: ChoiceOption<TrainingTime>[] = [
  { value: "MORNING", label: "Buổi sáng" },
  { value: "MIDDAY", label: "Buổi trưa" },
  { value: "EVENING", label: "Buổi tối" },
  { value: "VARIES", label: "Thay đổi" },
];

const TRAINING_TIME_OPTIONS_EN: ChoiceOption<TrainingTime>[] = [
  { value: "MORNING", label: "Morning" },
  { value: "MIDDAY", label: "Midday" },
  { value: "EVENING", label: "Evening" },
  { value: "VARIES", label: "It changes" },
];

/** The goals of the user. */
export function goalOptions(locale: Locale): ChoiceOption<Goal>[] {
  return locale === "en" ? GOAL_OPTIONS_EN : GOAL_OPTIONS_VI;
}

/** The unit systems the user can pick. */
export function unitOptions(locale: Locale): ChoiceOption<"METRIC" | "IMPERIAL">[] {
  return locale === "en" ? UNIT_OPTIONS_EN : UNIT_OPTIONS_VI;
}

/** The physiological options of the user. */
export function physiologicalOptions(
  locale: Locale,
): ChoiceOption<"FEMALE" | "MALE">[] {
  return locale === "en" ? PHYSIOLOGICAL_OPTIONS_EN : PHYSIOLOGICAL_OPTIONS_VI;
}

/** The activity levels of the user. */
export function activityOptions(locale: Locale): ChoiceOption<ActivityLevel>[] {
  return locale === "en" ? ACTIVITY_OPTIONS_EN : ACTIVITY_OPTIONS_VI;
}

/** The training experience of the user. */
export function experienceOptions(
  locale: Locale,
): ChoiceOption<TrainingExperience>[] {
  return locale === "en" ? EXPERIENCE_OPTIONS_EN : EXPERIENCE_OPTIONS_VI;
}

/** The places the user can train at. */
export function locationOptions(
  locale: Locale,
): ChoiceOption<WorkoutLocation>[] {
  return locale === "en" ? LOCATION_OPTIONS_EN : LOCATION_OPTIONS_VI;
}

/** The equipment the user can train with. */
export function equipmentOptions(locale: Locale): ChoiceOption<Equipment>[] {
  return locale === "en" ? EQUIPMENT_OPTIONS_EN : EQUIPMENT_OPTIONS_VI;
}

/** The kinds of training the user enjoys. */
export function preferenceOptions(
  locale: Locale,
): ChoiceOption<WorkoutPreference>[] {
  return locale === "en" ? PREFERENCE_OPTIONS_EN : PREFERENCE_OPTIONS_VI;
}

/** The ways the user prefers to eat. */
export function nutritionOptions(locale: Locale): ChoiceOption<NutritionStyle>[] {
  return locale === "en" ? NUTRITION_OPTIONS_EN : NUTRITION_OPTIONS_VI;
}

/** The food context of the user. */
export function foodContextOptions(locale: Locale): ChoiceOption<FoodContext>[] {
  return locale === "en" ? FOOD_CONTEXT_OPTIONS_EN : FOOD_CONTEXT_OPTIONS_VI;
}

/** The sleep ranges of the user. */
export function sleepOptions(locale: Locale): ChoiceOption<SleepRange>[] {
  return locale === "en" ? SLEEP_OPTIONS_EN : SLEEP_OPTIONS_VI;
}

/** The times of the day the user can train at. */
export function trainingTimeOptions(
  locale: Locale,
): ChoiceOption<TrainingTime>[] {
  return locale === "en" ? TRAINING_TIME_OPTIONS_EN : TRAINING_TIME_OPTIONS_VI;
}

/*
 * The English constants are kept as a thin wrapper over the locale functions
 * so the API and the existing tests keep working. The clients use the
 * functions above, because they render in the language of the user.
 */

/** @deprecated Use `goalOptions(locale)` instead. */
export const GOAL_OPTIONS = GOAL_OPTIONS_EN;
/** @deprecated Use `unitOptions(locale)` instead. */
export const UNIT_OPTIONS = UNIT_OPTIONS_EN;
/** @deprecated Use `physiologicalOptions(locale)` instead. */
export const PHYSIOLOGICAL_OPTIONS = PHYSIOLOGICAL_OPTIONS_EN;
/** @deprecated Use `activityOptions(locale)` instead. */
export const ACTIVITY_OPTIONS = ACTIVITY_OPTIONS_EN;
/** @deprecated Use `experienceOptions(locale)` instead. */
export const EXPERIENCE_OPTIONS = EXPERIENCE_OPTIONS_EN;
/** @deprecated Use `locationOptions(locale)` instead. */
export const LOCATION_OPTIONS = LOCATION_OPTIONS_EN;
/** @deprecated Use `equipmentOptions(locale)` instead. */
export const EQUIPMENT_OPTIONS = EQUIPMENT_OPTIONS_EN;
/** @deprecated Use `preferenceOptions(locale)` instead. */
export const PREFERENCE_OPTIONS = PREFERENCE_OPTIONS_EN;
/** @deprecated Use `nutritionOptions(locale)` instead. */
export const NUTRITION_OPTIONS = NUTRITION_OPTIONS_EN;
/** @deprecated Use `foodContextOptions(locale)` instead. */
export const FOOD_CONTEXT_OPTIONS = FOOD_CONTEXT_OPTIONS_EN;
/** @deprecated Use `sleepOptions(locale)` instead. */
export const SLEEP_OPTIONS = SLEEP_OPTIONS_EN;
/** @deprecated Use `trainingTimeOptions(locale)` instead. */
export const TRAINING_TIME_OPTIONS = TRAINING_TIME_OPTIONS_EN;

export const DURATION_OPTIONS = [20, 30, 45, 60, 75] as const;

export const DAYS_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;
