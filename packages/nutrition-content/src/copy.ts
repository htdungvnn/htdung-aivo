import type { MealType, RecommendationReason } from "@aivo/types";

import { DEFAULT_LOCALE, type Locale } from "@aivo/i18n";

/**
 * The user facing copy of the nutrition feature.
 *
 * The copy lives in one shared package so that the Web app and the Mobile app
 * say the same thing, and so that the wording can be reviewed in one place.
 *
 * Every string exists in Vietnamese and in English. Vietnamese is the
 * original wording, because Vietnamese is the default language of AIVO.
 */

/** The label of a meal slot. */
const MEAL_TYPE_LABELS_VI: Record<MealType, string> = {
  BREAKFAST: "Bữa sáng",
  LUNCH: "Bữa trưa",
  DINNER: "Bữa tối",
  SNACK: "Bữa phụ",
};

/** The label of a meal slot. */
const MEAL_TYPE_LABELS_EN: Record<MealType, string> = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  DINNER: "Dinner",
  SNACK: "Snack",
};

/** The label of a nutrition source. */
const NUTRITION_SOURCE_LABELS_VI = {
  VERIFIED_DATABASE: "Dữ liệu dinh dưỡng đã kiểm chứng",
  AIVO_CURATED: "Dữ liệu dinh dưỡng do AIVO tuyển chọn",
  USER_ENTERED: "Bạn tự nhập",
  AI_ESTIMATED: "Ước tính bởi AI",
} as const;

/** The label of a nutrition source. */
const NUTRITION_SOURCE_LABELS_EN = {
  VERIFIED_DATABASE: "Verified nutrition data",
  AIVO_CURATED: "AIVO nutrition data",
  USER_ENTERED: "Entered by you",
  AI_ESTIMATED: "AI estimate",
} as const;

/** The label of a confidence level. */
const CONFIDENCE_LABELS_VI = {
  HIGH: "Độ tin cậy cao",
  NEEDS_REVIEW: "Cần xem lại",
  UNABLE_TO_ESTIMATE: "Không thể ước tính",
} as const;

/** The label of a confidence level. */
const CONFIDENCE_LABELS_EN = {
  HIGH: "High confidence",
  NEEDS_REVIEW: "Needs review",
  UNABLE_TO_ESTIMATE: "Unable to estimate",
} as const;

/** The reason a recommendation fits, in a short sentence. */
const RECOMMENDATION_REASON_LABELS_VI: Record<RecommendationReason, string> = {
  HIGH_PROTEIN: "Giàu đạm",
  FITS_REMAINING_CALORIES: "Vừa hết lượng calo còn lại",
  WITHIN_BUDGET: "Nằm trong ngân sách",
  READY_QUICKLY: "Chế biến nhanh",
  MATCHES_PREFERENCE: "Hợp với sở thích của bạn",
  MATCHES_DIET: "Hợp với chế độ ăn của bạn",
};

/** The reason a recommendation fits, in a short sentence. */
const RECOMMENDATION_REASON_LABELS_EN: Record<RecommendationReason, string> = {
  HIGH_PROTEIN: "High protein",
  FITS_REMAINING_CALORIES: "Fits your remaining calories",
  WITHIN_BUDGET: "Within your budget",
  READY_QUICKLY: "Ready quickly",
  MATCHES_PREFERENCE: "Matches your preferences",
  MATCHES_DIET: "Matches your diet",
};

/** The message shown when no recommendation satisfies every constraint. */
const NO_RECOMMENDATION_NOTICE_VI =
  "Mình không tìm được lựa chọn phù hợp với tất cả các bộ lọc này. Hãy thử tăng ngân sách, cho phép thêm thời gian chuẩn bị, hoặc đổi món ăn.";

/** The message shown when no recommendation satisfies every constraint. */
const NO_RECOMMENDATION_NOTICE_EN =
  "I couldn't find a strong match for all of these filters. Try increasing the budget, allowing more preparation time, or changing the meal.";

/** The message shown when the weekly budget cannot cover the planned meals. */
const PLAN_INFEASIBLE_NOTICE_VI =
  "Một số sở thích đang xung đột. Ràng buộc khó nhất là ngân sách của bạn, không đủ cho các bữa ăn bạn yêu cầu.";

/** The message shown when the weekly budget cannot cover the planned meals. */
const PLAN_INFEASIBLE_NOTICE_EN =
  "Some preferences conflict. The hardest constraint is your budget, which does not cover the meals you asked for.";

/** The message shown when a scan cannot identify the meal confidently. */
const SCAN_FAILED_NOTICE_VI =
  "Mình không nhận dạng chắc chắn món ăn này. Hãy thử một ảnh khác hoặc tự thêm các món.";

/** The message shown when a scan cannot identify the meal confidently. */
const SCAN_FAILED_NOTICE_EN =
  "We couldn't confidently identify this meal. Try another photo or add the foods manually.";

/** The message shown when a user has logged nothing yet. */
const EMPTY_DIARY_NOTICE_VI =
  "Chưa có gì được ghi lại. Chụp ảnh bữa ăn của bạn, AIVO sẽ giúp ước tính.";

/** The message shown when a user has logged nothing yet. */
const EMPTY_DIARY_NOTICE_EN =
  "Nothing logged yet. Take a photo of your meal and AIVO will help estimate it.";

/** The label of a meal slot. */
export function mealTypeLabels(locale: Locale): Record<MealType, string> {
  return locale === "en" ? MEAL_TYPE_LABELS_EN : MEAL_TYPE_LABELS_VI;
}

/** The label of a nutrition source. */
export function nutritionSourceLabels(locale: Locale) {
  return locale === "en"
    ? NUTRITION_SOURCE_LABELS_EN
    : NUTRITION_SOURCE_LABELS_VI;
}

/** The label of a confidence level. */
export function confidenceLabels(locale: Locale) {
  return locale === "en" ? CONFIDENCE_LABELS_EN : CONFIDENCE_LABELS_VI;
}

/** The reason a recommendation fits, in a short sentence. */
export function recommendationReasonLabels(
  locale: Locale,
): Record<RecommendationReason, string> {
  return locale === "en"
    ? RECOMMENDATION_REASON_LABELS_EN
    : RECOMMENDATION_REASON_LABELS_VI;
}

/** The message shown when no recommendation satisfies every constraint. */
export function noRecommendationNotice(locale: Locale): string {
  return locale === "en"
    ? NO_RECOMMENDATION_NOTICE_EN
    : NO_RECOMMENDATION_NOTICE_VI;
}

/** The message shown when the weekly budget cannot cover the planned meals. */
export function planInfeasibleNotice(locale: Locale): string {
  return locale === "en" ? PLAN_INFEASIBLE_NOTICE_EN : PLAN_INFEASIBLE_NOTICE_VI;
}

/** The message shown when a scan cannot identify the meal confidently. */
export function scanFailedNotice(locale: Locale): string {
  return locale === "en" ? SCAN_FAILED_NOTICE_EN : SCAN_FAILED_NOTICE_VI;
}

/** The message shown when a user has logged nothing yet. */
export function emptyDiaryNotice(locale: Locale): string {
  return locale === "en" ? EMPTY_DIARY_NOTICE_EN : EMPTY_DIARY_NOTICE_VI;
}

/*
 * The English constants are kept as a thin wrapper over the locale functions
 * so the API and the existing tests keep working. The clients use the
 * functions above, because they render in the language of the user.
 */

/** @deprecated Use `mealTypeLabels(locale)` instead. */
export const MEAL_TYPE_LABELS = MEAL_TYPE_LABELS_EN;
/** @deprecated Use `nutritionSourceLabels(locale)` instead. */
export const NUTRITION_SOURCE_LABELS = NUTRITION_SOURCE_LABELS_EN;
/** @deprecated Use `confidenceLabels(locale)` instead. */
export const CONFIDENCE_LABELS = CONFIDENCE_LABELS_EN;
/** @deprecated Use `recommendationReasonLabels(locale)` instead. */
export const RECOMMENDATION_REASON_LABELS = RECOMMENDATION_REASON_LABELS_EN;
/** @deprecated Use `noRecommendationNotice(locale)` instead. */
export const NO_RECOMMENDATION_NOTICE = NO_RECOMMENDATION_NOTICE_EN;
/** @deprecated Use `planInfeasibleNotice(locale)` instead. */
export const PLAN_INFEASIBLE_NOTICE = PLAN_INFEASIBLE_NOTICE_EN;
/** @deprecated Use `scanFailedNotice(locale)` instead. */
export const SCAN_FAILED_NOTICE = SCAN_FAILED_NOTICE_EN;
/** @deprecated Use `emptyDiaryNotice(locale)` instead. */
export const EMPTY_DIARY_NOTICE = EMPTY_DIARY_NOTICE_EN;

/** The default locale, re-exported so the clients share one source of truth. */
export { DEFAULT_LOCALE };
