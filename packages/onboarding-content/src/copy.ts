import type { OnboardingStep } from "@aivo/types";

import type { Locale } from "@aivo/i18n";

/**
 * The copy of the onboarding flow.
 *
 * The questions and their supporting text live here so the Web and the Mobile
 * client ask the same thing in the same words. Only the layout differs.
 *
 * Every string exists in Vietnamese and in English. Vietnamese is the
 * original wording, because Vietnamese is the default language of AIVO.
 */

/** The title of every step. */
const STEP_TITLES_VI: Record<OnboardingStep, string> = {
  WELCOME: "Hãy cùng xây dựng kế hoạch quanh cuộc sống của bạn.",
  PRIMARY_GOAL: "Mục tiêu chính của bạn lúc này là gì?",
  BASIC_PROFILE: "Một vài thông tin cơ bản về bạn",
  BODY_PROFILE: "Cho chúng tôi biết bạn bắt đầu từ đâu",
  ACTIVITY_LEVEL: "Một ngày bình thường của bạn trông như thế nào?",
  TRAINING_EXPERIENCE: "Bạn đã tập luyện được bao lâu rồi?",
  WORKOUT_LOCATION: "Bạn tập ở đâu và tập như thế nào",
  WORKOUT_FREQUENCY: "Bạn có thể dành bao nhiêu thời gian?",
  NUTRITION_INTRO: "Dinh dưỡng là nửa còn lại",
  NUTRITION_STYLE: "Bạn thích ăn như thế nào?",
  LIFESTYLE: "Một tuần của bạn diễn ra thế nào?",
  REVIEW: "Đây là những gì chúng tôi đã ghi nhận",
};

/** The title of every step. */
const STEP_TITLES_EN: Record<OnboardingStep, string> = {
  WELCOME: "Let’s build a plan around your life.",
  PRIMARY_GOAL: "What’s your main goal right now?",
  BASIC_PROFILE: "A few basics about you",
  BODY_PROFILE: "Tell us where you’re starting",
  ACTIVITY_LEVEL: "What does a normal day look like?",
  TRAINING_EXPERIENCE: "How experienced are you with training?",
  WORKOUT_LOCATION: "Where and how you train",
  WORKOUT_FREQUENCY: "How much time can you give it?",
  NUTRITION_INTRO: "Nutrition is the other half",
  NUTRITION_STYLE: "How do you prefer to eat?",
  LIFESTYLE: "How do you live through the week?",
  REVIEW: "Here’s what we’ve learned",
};

/** The supporting text of every step. */
const STEP_LEADS_VI: Partial<Record<OnboardingStep, string>> = {
  PRIMARY_GOAL:
    "Bạn có thể thay đổi sau. AIVO bắt đầu từ điều quan trọng nhất với bạn lúc này.",
  BASIC_PROFILE:
    "Chúng tôi dùng thông tin này để cải thiện ước tính dinh dưỡng và vận động của bạn.",
  WORKOUT_FREQUENCY:
    "Hãy chọn điều khớp với lịch thực tế, không phải tuần hoàn hảo.",
  NUTRITION_STYLE: "Chỉ những cách ăn mà AIVO thực sự có thể lên kế hoạch mới được liệt kê.",
  LIFESTYLE:
    "Điều này giúp AIVO đặt lịch tập vào một ngày thực tế.",
  REVIEW: "Hãy sửa bất cứ điều gì chưa đúng trước khi kế hoạch được tạo.",
};

/** The supporting text of every step. */
const STEP_LEADS_EN: Partial<Record<OnboardingStep, string>> = {
  PRIMARY_GOAL:
    "You can change this later. AIVO starts with what matters most to you now.",
  BASIC_PROFILE:
    "We use this to improve your nutrition and activity estimates.",
  WORKOUT_FREQUENCY:
    "Choose what fits your real schedule, not your perfect week.",
  NUTRITION_STYLE: "Only the modes AIVO can really plan for are listed.",
  LIFESTYLE:
    "This helps AIVO place your training in a day that actually exists.",
  REVIEW: "Correct anything that doesn’t look right before the plan is built.",
};

/** The explanation of why AIVO asks, shown next to the question. */
const STEP_CONTEXT_VI: Partial<Record<OnboardingStep, string>> = {
  PRIMARY_GOAL:
    "Mục tiêu của bạn quyết định kế hoạch đẩy mạnh đến đâu và ở đâu cho phép bạn nghỉ.",
  BASIC_PROFILE:
    "Tuổi và số đo cơ thể giúp AIVO ước tính nhu cầu năng lượng và đặt mục tiêu thực tế.",
  BODY_PROFILE:
    "Điểm bắt đầu của bạn là mốc tham chiếu cho mọi lần kiểm tra tiến độ sau này.",
  ACTIVITY_LEVEL:
    "Mức vận động trong một ngày bình thường quyết định kế hoạch cần dành bao nhiêu năng lượng.",
  TRAINING_EXPERIENCE:
    "Kinh nghiệm của bạn quyết định độ phức tạp của bài tập và mức chi tiết của hướng dẫn.",
  WORKOUT_LOCATION:
    "Một kế hoạch bạn không thể làm ở nơi bạn đang ở thì không phải là kế hoạch.",
  WORKOUT_FREQUENCY:
    "Một lịch tập duy trì được còn giá trị hơn một lịch hoàn hảo bạn bỏ dở trong tuần thứ hai.",
  NUTRITION_STYLE:
    "Cách bạn thích ăn quyết định mục tiêu dinh dưỡng hằng ngày trên thực tế trông như thế nào.",
  LIFESTYLE:
    "Giấc ngủ và lịch sinh hoạt quyết định lúc tập luyện khớp với một ngày bình thường.",
  REVIEW: "Tất cả những gì AIVO sẽ dựa vào để tạo kế hoạch đầu tiên, ở cùng một chỗ.",
};

/** The explanation of why AIVO asks, shown next to the question. */
const STEP_CONTEXT_EN: Partial<Record<OnboardingStep, string>> = {
  PRIMARY_GOAL:
    "Your goal decides how hard your plan pushes and where it lets you rest.",
  BASIC_PROFILE:
    "Age and body measurements let AIVO estimate your energy needs and set realistic targets.",
  BODY_PROFILE:
    "Your starting point is the reference every later progress check is measured against.",
  ACTIVITY_LEVEL:
    "How much you move on a normal day changes how much energy your plan should budget.",
  TRAINING_EXPERIENCE:
    "Your experience decides how complex the exercises are and how much detail the instructions need.",
  WORKOUT_LOCATION:
    "A plan you cannot do where you actually are is not a plan.",
  WORKOUT_FREQUENCY:
    "A schedule you can keep is worth more than a perfect one you abandon in week two.",
  NUTRITION_STYLE:
    "How you like to eat decides what your daily targets look like in practice.",
  LIFESTYLE:
    "Sleep and schedule shape when your training fits into a normal day.",
  REVIEW: "Everything AIVO will base your first plan on, in one place.",
};

/** The labels of the multi choice groups of a step. */
const FIELDSET_LABELS_VI: Record<string, string> = {
  workoutLocations: "Bạn thường muốn tập ở đâu?",
  availableEquipment: "Bạn có thể tập bằng những gì?",
  workoutPreferences: "Bạn thích tập loại nào?",
};

/** The labels of the multi choice groups of a step. */
const FIELDSET_LABELS_EN: Record<string, string> = {
  workoutLocations: "Where do you usually want to train?",
  availableEquipment: "What can you train with?",
  workoutPreferences: "What do you enjoy training?",
};

/** The labels of the rows of the review summary. */
const REVIEW_LABELS_VI = {
  goal: "Mục tiêu của bạn",
  start: "Điểm bắt đầu của bạn",
  training: "Lịch tập",
  experience: "Kinh nghiệm",
  nutrition: "Dinh dưỡng",
} as const;

/** The labels of the rows of the review summary. */
const REVIEW_LABELS_EN = {
  goal: "Your goal",
  start: "Your start",
  training: "Training",
  experience: "Experience",
  nutrition: "Nutrition",
} as const;

/**
 * The summary of the training schedule.
 *
 * The unit of the duration is the one the user picked, so the schedule reads
 * in the same system as the body measurements above it.
 */
const TRAINING_SUMMARY_VI = (days: number, minutes: number): string =>
  `${days} ngày · ${minutes} phút`;

/** The summary of the training schedule. */
const TRAINING_SUMMARY_EN = (days: number, minutes: number): string =>
  `${days} days · ${minutes} min`;

/** The summary of the training schedule, in the language of the locale. */
export function trainingSummary(
  locale: Locale,
  days: number,
  minutes: number,
): string {
  return locale === "en"
    ? TRAINING_SUMMARY_EN(days, minutes)
    : TRAINING_SUMMARY_VI(days, minutes);
}

/** The title of every step. */
export function stepTitles(locale: Locale): Record<OnboardingStep, string> {
  return locale === "en" ? STEP_TITLES_EN : STEP_TITLES_VI;
}

/** The supporting text of every step. */
export function stepLeads(
  locale: Locale,
): Partial<Record<OnboardingStep, string>> {
  return locale === "en" ? STEP_LEADS_EN : STEP_LEADS_VI;
}

/** The explanation of why AIVO asks, shown next to the question. */
export function stepContext(
  locale: Locale,
): Partial<Record<OnboardingStep, string>> {
  return locale === "en" ? STEP_CONTEXT_EN : STEP_CONTEXT_VI;
}

/** The labels of the multi choice groups of a step. */
export function fieldsetLabels(locale: Locale): Record<string, string> {
  return locale === "en" ? FIELDSET_LABELS_EN : FIELDSET_LABELS_VI;
}

/** The labels of the rows of the review summary. */
export function reviewLabels(
  locale: Locale,
): Record<keyof typeof REVIEW_LABELS_VI, string> {
  return locale === "en" ? REVIEW_LABELS_EN : REVIEW_LABELS_VI;
}

/*
 * The English constants are kept as a thin wrapper over the locale functions
 * so the API and the existing tests keep working. The clients use the
 * functions above, because they render in the language of the user.
 */

/** @deprecated Use `stepTitles(locale)` instead. */
export const STEP_TITLES = STEP_TITLES_EN;
/** @deprecated Use `stepLeads(locale)` instead. */
export const STEP_LEADS = STEP_LEADS_EN;
/** @deprecated Use `stepContext(locale)` instead. */
export const STEP_CONTEXT = STEP_CONTEXT_EN;
/** @deprecated Use `fieldsetLabels(locale)` instead. */
export const FIELDSET_LABELS = FIELDSET_LABELS_EN;
