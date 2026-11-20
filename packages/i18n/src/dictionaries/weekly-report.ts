import type {
  WeeklyComparison,
  WeeklyFocusKind,
  WeeklyImprovementKind,
  WeeklyInsightKind,
  WeeklyRecoverySummary,
  WeeklyReportDetailLevel,
  WeeklyReportSection,
} from "@aivo/types";

import type { TranslationKey } from "./index";

/**
 * The weekly report copy of AIVO.
 *
 * The report is the summary of a week of the user, so the copy states what
 * the week showed and never shames: a light week is a light week, not a
 * failure. The copy celebrates and always stays factual.
 *
 * The server sends the kind of a statement and the numbers it is based on,
 * and the dictionary turns them into a sentence in the language of the
 * visitor. The only exception is the email, which is rendered on the server
 * and therefore uses the locale of the user.
 */
export const weeklyReport = {
  vi: {
    "weeklyReport.title": "Báo cáo tuần",
    "weeklyReport.history.title": "BÁO CÁO TUẦN",
    "weeklyReport.loading": "Đang tải báo cáo tuần...",
    "weeklyReport.loadFailed": "Không tải được báo cáo tuần",
    "weeklyReport.empty":
      "Chưa có báo cáo tuần nào. Hãy ghi nhận cân nặng, bữa ăn và buổi tập để có báo cáo.",
    "weeklyReport.emptyDetail":
      "Báo cáo của tuần vừa rồi sẽ xuất hiện ở đây ngay khi bạn có dữ liệu.",
    "weeklyReport.retry": "Thử lại",
    "weeklyReport.depth.basic.title": "Báo cáo tuần đầy đủ",
    "weeklyReport.depth.basic.body":
      "Báo cáo tuần cơ bản đã có chuỗi ngày, số buổi tập và calo. Gói Plus và Pro mở thêm nhận xét chuyên sâu, mức tải tập luyện và mục tiêu cho tuần tới.",
    "weeklyReport.depth.basic.cta": "Xem các gói",
    "weeklyReport.section.OVERVIEW": "TỔNG QUAN",
    "weeklyReport.section.GOAL": "MỤC TIÊU",
    "weeklyReport.section.TRAINING": "TẬP LUYỆN",
    "weeklyReport.section.NUTRITION": "DINH DƯỠNG",
    "weeklyReport.section.ACTIVITY": "VẬN ĐỘNG",
    "weeklyReport.section.RECOVERY": "HỒI PHỤC",
    "weeklyReport.section.MISSIONS": "NHIỆM VỤ",
    "weeklyReport.section.ACHIEVEMENTS": "THÀNH TỰU",
    "weeklyReport.section.INSIGHTS": "NHẬN XÉT",
    "weeklyReport.section.NEXT_WEEK": "TUẦN TỚI",
    "weeklyReport.week": "Tuần {from} – {to}",
    "weeklyReport.firstWeek": "TUẦN ĐẦU TIÊN VỚI AIVO",
    "weeklyReport.firstWeek.hint":
      "Báo cáo tuần sau sẽ có so sánh với tuần này.",
    "weeklyReport.score": "Điểm nhất quán",
    "weeklyReport.score.hint":
      "Điểm theo dõi luyện tập dựa trên mục tiêu của bạn, không phải chỉ số sức khoẻ.",
    "weeklyReport.score.components": "Chi tiết điểm",
    "weeklyReport.score.component.workout": "Tập luyện",
    "weeklyReport.score.component.nutrition": "Dinh dưỡng",
    "weeklyReport.score.component.missions": "Nhiệm vụ",
    "weeklyReport.score.component.recovery": "Hồi phục",
    "weeklyReport.score.component.activity": "Vận động",
    "weeklyReport.missing": "Chưa có dữ liệu",
    "weeklyReport.notApplicable": "Không áp dụng",
    "weeklyReport.trend.up": "Tăng",
    "weeklyReport.trend.down": "Giảm",
    "weeklyReport.trend.stable": "Đi ngang",
    "weeklyReport.trend.no_baseline": "Chưa có tuần trước để so sánh",
    "weeklyReport.trend.insufficient_data": "Chưa đủ dữ liệu để so sánh",
    "weeklyReport.trend.change": "{value} so với tuần trước",
    "weeklyReport.metric.workout.sessions": "Buổi tập",
    "weeklyReport.metric.workout.minutes": "Phút tập",
    "weeklyReport.metric.nutrition.calories": "Calo trung bình",
    "weeklyReport.metric.nutrition.protein": "Protein trung bình",
    "weeklyReport.metric.missions.completion": "Nhiệm vụ hoàn thành",
    "weeklyReport.metric.streak.days": "Chuỗi ngày",
    "weeklyReport.metric.goal.progress": "Tiến độ mục tiêu",
    "weeklyReport.metric.activity.steps": "Bước chân",
    "weeklyReport.unit.sessions": "buổi",
    "weeklyReport.unit.min": "phút",
    "weeklyReport.unit.kcal": "kcal",
    "weeklyReport.unit.g": "g",
    "weeklyReport.unit.percent": "%",
    "weeklyReport.unit.days": "ngày",
    "weeklyReport.unit.steps": "bước",
    "weeklyReport.unit.kg": "kg",
    "weeklyReport.workout.sessions": "{completed} / {planned} buổi tập",
    "weeklyReport.workout.duration": "{minutes} phút tập",
    "weeklyReport.workout.missed": "Bỏ lỡ {count} buổi",
    "weeklyReport.nutrition.logged": "Đã ghi {logged} / {expected} ngày",
    "weeklyReport.nutrition.calorieTarget": "Mục tiêu {target} kcal",
    "weeklyReport.nutrition.proteinTarget": "Mục tiêu {target} g protein",
    "weeklyReport.nutrition.daysWithinTarget": "{count} ngày đúng calo",
    "weeklyReport.nutrition.daysReachingProtein": "{count} ngày đủ protein",
    "weeklyReport.missions.completed": "{completed} / {total} nhiệm vụ",
    "weeklyReport.missions.perfectDays": "{count} ngày hoàn hảo",
    "weeklyReport.missions.streak": "{days} ngày liên tục",
    "weeklyReport.recovery.ready": "Bạn đã sẵn sàng cho tuần mới",
    "weeklyReport.recovery.mostly_ready": "Cơ thể bạn đang ổn",
    "weeklyReport.recovery.moderate_recovery_needed":
      "Cơ thể cần nghỉ thêm một chút",
    "weeklyReport.recovery.recovery_recommended":
      "Cơ thể bạn đang cần một tuần nhẹ hơn",
    "weeklyReport.recovery.insufficient_data":
      "Chưa đủ dữ liệu để đánh giá hồi phục",
    "weeklyReport.recovery.missingInputs":
      "Cần thêm: {inputs} để đánh giá hồi phục chính xác hơn.",
    "weeklyReport.recovery.input.sleep": "giấc ngủ",
    "weeklyReport.recovery.input.soreness": "mức đau cơ",
    "weeklyReport.recovery.input.energy": "mức năng lượng",
    "weeklyReport.goal.progress": "Đã hoàn thành {percent}% mục tiêu",
    "weeklyReport.goal.startWeight": "Bắt đầu {weight} kg",
    "weeklyReport.goal.currentWeight": "Hiện tại {weight} kg",
    "weeklyReport.goal.targetWeight": "Mục tiêu {weight} kg",
    "weeklyReport.body.completeness": "Đủ dữ liệu {percent}%",
    "weeklyReport.focus.WORKOUT": "{target} buổi tập trong tuần",
    "weeklyReport.focus.PROTEIN": "Đạt {target} g protein mỗi ngày",
    "weeklyReport.focus.CALORIES": "Giữ calo quanh {target} kcal",
    "weeklyReport.focus.SLEEP": "Ngủ {target} phút mỗi đêm",
    "weeklyReport.focus.MISSIONS": "Hoàn thành nhiệm vụ trong {target} ngày",
    "weeklyReport.focus.ACTIVITY": "{target} bước mỗi ngày",
    "weeklyReport.insight.TRAINING": "Tập luyện",
    "weeklyReport.insight.NUTRITION": "Dinh dưỡng",
    "weeklyReport.insight.RECOVERY": "Hồi phục",
    "weeklyReport.insight.ACTIVITY": "Vận động",
    "weeklyReport.insight.BODY": "Cơ thể",
    "weeklyReport.insight.GOAL": "Mục tiêu",
    "weeklyReport.insight.MISSIONS": "Nhiệm vụ",
    "weeklyReport.improvement.NUTRITION": "Ăn đủ protein đều đặn",
    "weeklyReport.improvement.TRAINING": "Tập luyện đều đặn",
    "weeklyReport.improvement.RECOVERY": "Hồi phục",
    "weeklyReport.improvement.ACTIVITY": "Vận động",
    "weeklyReport.improvement.MISSIONS": "Nhiệm vụ hằng ngày",
    "weeklyReport.improvement.gap": "Còn thiếu {gap} {unit}",
    "weeklyReport.preferences.title": "CÀI ĐẶT BÁO CÁO TUẦN",
    "weeklyReport.preferences.enabled": "Gửi báo cáo tuần cho tôi",
    "weeklyReport.preferences.deliveryDay": "Ngày gửi",
    "weeklyReport.preferences.deliveryTime": "Giờ gửi",
    "weeklyReport.preferences.timezone": "Múi giờ",
    "weeklyReport.preferences.detailLevel": "Mức chi tiết trong email",
    "weeklyReport.preferences.detailLevel.FULL": "Đầy đủ",
    "weeklyReport.preferences.detailLevel.SUMMARY": "Tóm tắt",
    "weeklyReport.preferences.detailLevel.MINIMAL": "Tối giản",
    "weeklyReport.preferences.emailEnabled": "Gửi qua email",
    "weeklyReport.preferences.saved": "Đã lưu cài đặt báo cáo tuần",
    "weeklyReport.preferences.saveFailed": "Không lưu được cài đặt báo cáo tuần",
    "weeklyReport.day.0": "Chủ nhật",
    "weeklyReport.day.1": "Thứ hai",
    "weeklyReport.day.2": "Thứ ba",
    "weeklyReport.day.3": "Thứ tư",
    "weeklyReport.day.4": "Thứ năm",
    "weeklyReport.day.5": "Thứ sáu",
    "weeklyReport.day.6": "Thứ bảy",
    "weeklyReport.a11y.report": "Báo cáo tuần",
    "weeklyReport.a11y.score": "Điểm nhất quán {score} trên 100",
    "weeklyReport.a11y.trend": "So với tuần trước: {direction}",
    "weeklyReport.a11y.missing": "{label}: chưa có dữ liệu",
  },
  en: {
    "weeklyReport.title": "Weekly Report",
    "weeklyReport.history.title": "WEEKLY REPORTS",
    "weeklyReport.loading": "Loading the weekly report...",
    "weeklyReport.loadFailed": "The weekly report could not be loaded",
    "weeklyReport.empty":
      "There is no weekly report yet. Log your weight, your meals and your sessions to get one.",
    "weeklyReport.emptyDetail":
      "The report of the week that just ended will show up here as soon as you have data.",
    "weeklyReport.retry": "Try again",
    "weeklyReport.depth.basic.title": "The full weekly report",
    "weeklyReport.depth.basic.body":
      "The basic report already carries your streak, your sessions and your calories. The Plus and Pro plans add the insights, the load of the week and the targets of next week.",
    "weeklyReport.depth.basic.cta": "See the plans",
    "weeklyReport.section.OVERVIEW": "OVERVIEW",
    "weeklyReport.section.GOAL": "GOAL",
    "weeklyReport.section.TRAINING": "TRAINING",
    "weeklyReport.section.NUTRITION": "NUTRITION",
    "weeklyReport.section.ACTIVITY": "ACTIVITY",
    "weeklyReport.section.RECOVERY": "RECOVERY",
    "weeklyReport.section.MISSIONS": "MISSIONS",
    "weeklyReport.section.ACHIEVEMENTS": "ACHIEVEMENTS",
    "weeklyReport.section.INSIGHTS": "INSIGHTS",
    "weeklyReport.section.NEXT_WEEK": "NEXT WEEK",
    "weeklyReport.week": "Week of {from} – {to}",
    "weeklyReport.firstWeek": "YOUR FIRST WEEK WITH AIVO",
    "weeklyReport.firstWeek.hint":
      "The next report will compare this week with the one after it.",
    "weeklyReport.score": "Consistency Score",
    "weeklyReport.score.hint":
      "A coaching score against your own goals, not a health score.",
    "weeklyReport.score.components": "Score breakdown",
    "weeklyReport.score.component.workout": "Workout",
    "weeklyReport.score.component.nutrition": "Nutrition",
    "weeklyReport.score.component.missions": "Missions",
    "weeklyReport.score.component.recovery": "Recovery",
    "weeklyReport.score.component.activity": "Activity",
    "weeklyReport.missing": "No data",
    "weeklyReport.notApplicable": "Not applicable",
    "weeklyReport.trend.up": "Up",
    "weeklyReport.trend.down": "Down",
    "weeklyReport.trend.stable": "Stable",
    "weeklyReport.trend.no_baseline": "There is no previous week to compare with",
    "weeklyReport.trend.insufficient_data": "There is not enough data to compare",
    "weeklyReport.trend.change": "{value} against last week",
    "weeklyReport.metric.workout.sessions": "Sessions",
    "weeklyReport.metric.workout.minutes": "Training minutes",
    "weeklyReport.metric.nutrition.calories": "Average calories",
    "weeklyReport.metric.nutrition.protein": "Average protein",
    "weeklyReport.metric.missions.completion": "Missions completed",
    "weeklyReport.metric.streak.days": "Day streak",
    "weeklyReport.metric.goal.progress": "Goal progress",
    "weeklyReport.metric.activity.steps": "Steps",
    "weeklyReport.unit.sessions": "sessions",
    "weeklyReport.unit.min": "min",
    "weeklyReport.unit.kcal": "kcal",
    "weeklyReport.unit.g": "g",
    "weeklyReport.unit.percent": "%",
    "weeklyReport.unit.days": "days",
    "weeklyReport.unit.steps": "steps",
    "weeklyReport.unit.kg": "kg",
    "weeklyReport.workout.sessions": "{completed} / {planned} sessions",
    "weeklyReport.workout.duration": "{minutes} minutes of training",
    "weeklyReport.workout.missed": "{count} missed sessions",
    "weeklyReport.nutrition.logged": "Logged {logged} / {expected} days",
    "weeklyReport.nutrition.calorieTarget": "Target {target} kcal",
    "weeklyReport.nutrition.proteinTarget": "Target {target} g of protein",
    "weeklyReport.nutrition.daysWithinTarget": "{count} days within the calorie target",
    "weeklyReport.nutrition.daysReachingProtein": "{count} days reached the protein target",
    "weeklyReport.missions.completed": "{completed} / {total} missions",
    "weeklyReport.missions.perfectDays": "{count} perfect days",
    "weeklyReport.missions.streak": "{days} consecutive days",
    "weeklyReport.recovery.ready": "You are ready for a new week",
    "weeklyReport.recovery.mostly_ready": "Your body is doing well",
    "weeklyReport.recovery.moderate_recovery_needed":
      "Your body could use a little more rest",
    "weeklyReport.recovery.recovery_recommended":
      "Your body is asking for a lighter week",
    "weeklyReport.recovery.insufficient_data":
      "There is not enough data to read your recovery",
    "weeklyReport.recovery.missingInputs":
      "Still needed: {inputs}, to read your recovery more accurately.",
    "weeklyReport.recovery.input.sleep": "sleep",
    "weeklyReport.recovery.input.soreness": "soreness",
    "weeklyReport.recovery.input.energy": "energy",
    "weeklyReport.goal.progress": "{percent}% of your goal reached",
    "weeklyReport.goal.startWeight": "Started at {weight} kg",
    "weeklyReport.goal.currentWeight": "Now at {weight} kg",
    "weeklyReport.goal.targetWeight": "Target {weight} kg",
    "weeklyReport.body.completeness": "{percent}% of the data recorded",
    "weeklyReport.focus.WORKOUT": "{target} sessions next week",
    "weeklyReport.focus.PROTEIN": "Reach {target} g of protein a day",
    "weeklyReport.focus.CALORIES": "Stay around {target} kcal",
    "weeklyReport.focus.SLEEP": "Sleep {target} minutes a night",
    "weeklyReport.focus.MISSIONS": "Complete your missions on {target} days",
    "weeklyReport.focus.ACTIVITY": "{target} steps a day",
    "weeklyReport.insight.TRAINING": "Training",
    "weeklyReport.insight.NUTRITION": "Nutrition",
    "weeklyReport.insight.RECOVERY": "Recovery",
    "weeklyReport.insight.ACTIVITY": "Activity",
    "weeklyReport.insight.BODY": "Body",
    "weeklyReport.insight.GOAL": "Goal",
    "weeklyReport.insight.MISSIONS": "Missions",
    "weeklyReport.improvement.NUTRITION": "Protein consistency",
    "weeklyReport.improvement.TRAINING": "Training consistency",
    "weeklyReport.improvement.RECOVERY": "Recovery",
    "weeklyReport.improvement.ACTIVITY": "Activity",
    "weeklyReport.improvement.MISSIONS": "Daily missions",
    "weeklyReport.improvement.gap": "{gap} {unit} short",
    "weeklyReport.preferences.title": "WEEKLY REPORT SETTINGS",
    "weeklyReport.preferences.enabled": "Send me my weekly report",
    "weeklyReport.preferences.deliveryDay": "Delivery day",
    "weeklyReport.preferences.deliveryTime": "Delivery time",
    "weeklyReport.preferences.timezone": "Timezone",
    "weeklyReport.preferences.detailLevel": "Detail level of the email",
    "weeklyReport.preferences.detailLevel.FULL": "Full",
    "weeklyReport.preferences.detailLevel.SUMMARY": "Summary",
    "weeklyReport.preferences.detailLevel.MINIMAL": "Minimal",
    "weeklyReport.preferences.emailEnabled": "Send it by email",
    "weeklyReport.preferences.saved": "The weekly report settings are saved",
    "weeklyReport.preferences.saveFailed":
      "The weekly report settings could not be saved",
    "weeklyReport.day.0": "Sunday",
    "weeklyReport.day.1": "Monday",
    "weeklyReport.day.2": "Tuesday",
    "weeklyReport.day.3": "Wednesday",
    "weeklyReport.day.4": "Thursday",
    "weeklyReport.day.5": "Friday",
    "weeklyReport.day.6": "Saturday",
    "weeklyReport.a11y.report": "Weekly report",
    "weeklyReport.a11y.score": "Consistency score {score} out of 100",
    "weeklyReport.a11y.trend": "Against last week: {direction}",
    "weeklyReport.a11y.missing": "{label}: no data",
  },
} satisfies { vi: Record<string, string>; en: Record<string, string> };

/**
 * The key of the label of a metric.
 */
export function weeklyMetricKey(id: string): TranslationKey {
  return `weeklyReport.metric.${id}` as TranslationKey;
}

/**
 * The key of the unit of a metric.
 */
export function weeklyUnitKey(unit: string): TranslationKey {
  return `weeklyReport.unit.${unit}` as TranslationKey;
}

/**
 * The key of the section of the report.
 */
export function weeklySectionKey(section: WeeklyReportSection): TranslationKey {
  return `weeklyReport.section.${section}` as TranslationKey;
}

/**
 * The key of the kind of an insight.
 */
export function weeklyInsightKindKey(kind: WeeklyInsightKind): TranslationKey {
  return `weeklyReport.insight.${kind}` as TranslationKey;
}

/**
 * The key of the kind of an improvement area.
 */
export function weeklyImprovementKindKey(
  kind: WeeklyImprovementKind,
): TranslationKey {
  return `weeklyReport.improvement.${kind}` as TranslationKey;
}

/**
 * The key of the kind of a target of the next week.
 */
export function weeklyFocusKindKey(kind: WeeklyFocusKind): TranslationKey {
  return `weeklyReport.focus.${kind}` as TranslationKey;
}

/**
 * The key of the state of the recovery.
 */
export function weeklyRecoveryStateKey(
  state: WeeklyRecoverySummary["state"],
): TranslationKey {
  return `weeklyReport.recovery.${state}` as TranslationKey;
}

/**
 * The key of the direction of a trend.
 */
export function weeklyTrendKey(
  direction: WeeklyComparison["direction"],
): TranslationKey {
  return `weeklyReport.trend.${direction}` as TranslationKey;
}

/**
 * The key of the day of the week of the delivery.
 */
export function weeklyDeliveryDayKey(day: number): TranslationKey {
  return `weeklyReport.day.${day}` as TranslationKey;
}

/**
 * The key of the detail level of the email.
 */
export function weeklyDetailLevelKey(
  level: WeeklyReportDetailLevel,
): TranslationKey {
  return `weeklyReport.preferences.detailLevel.${level}` as TranslationKey;
}

/**
 * The key of the input the recovery estimate could not use.
 */
export function weeklyRecoveryInputKey(input: string): TranslationKey {
  return `weeklyReport.recovery.input.${input}` as TranslationKey;
}
