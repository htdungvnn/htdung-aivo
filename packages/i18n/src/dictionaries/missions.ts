import type { TranslationKey } from "./index";

/**
 * The daily missions and streak copy of AIVO.
 *
 * The copy celebrates the consistency and never shames the user. A missed
 * day is a day that is missed, not a failure: the streak freeze exists to
 * soften it, and the copy offers the recovery instead of the accusation.
 *
 * The server sends the kind of a mission and the numbers it is based on, and
 * the dictionary turns them into a sentence in the language of the visitor.
 */
export const missions = {
  vi: {
    "missions.title": "Nhiệm vụ hôm nay",
    "missions.loading": "Đang tải nhiệm vụ...",
    "missions.loadFailed": "Không tải được nhiệm vụ",
    "missions.empty":
      "Chưa có nhiệm vụ. Hoàn tất thiết lập để AIVO lập kế hoạch cho bạn.",
    "missions.streak": "{days} ngày liên tiếp",
    "missions.streak.none": "Chưa có chuỗi ngày",
    "missions.streak.title": "Chuỗi ngày",
    "missions.streak.unit": "ngày liên tiếp",
    "missions.streak.days": "{days} ngày",
    "missions.share": "Chia sẻ chuỗi ngày",
    "missions.shareMessage":
      "Mình đã giữ chuỗi {days} ngày liên tiếp với AIVO. Thử cùng mình nhé: {url}",
    "missions.shareCopied": "Đã sao chép lời mời.",
    "missions.shareFailed": "Không chia sẻ được. Hãy thử lại.",
    "missions.goal.title": "MỤC TIÊU HÔM NAY",
    "missions.goal.progress": "{earned} / {required} XP",
    "missions.goal.complete": "🔥 HOÀN THÀNH MỤC TIÊU",
    "missions.goal.missionsLeft":
      "{count} nhiệm vụ đang chờ. Chỉ cần hoàn thành một phần để đạt mục tiêu hôm nay.",
    "missions.goal.xpLeft": "Còn {xp} XP để đạt mục tiêu hôm nay.",
    "missions.goal.xpLeftMissions":
      "Còn {xp} XP để đạt mục tiêu hôm nay, chỉ cần thêm {count} nhiệm vụ.",
    "missions.goal.oneMissionLeft": "Còn 1 nhiệm vụ để giữ chuỗi ngày.",
    "missions.mission.completed": "✓ {title}",
    "missions.mission.pending": "○ {title}",
    "missions.mission.progress": "{current} / {target} {unit}",
    "missions.mission.xp": "+{xp} XP",
    "missions.mission.manual": "Bấm để hoàn thành",
    "missions.mission.done": "Đã hoàn thành",
    "missions.kind.MORNING_CHECK_IN": "Check-in buổi sáng",
    "missions.kind.EVENING_CHECK_IN": "Check-in buổi tối",
    "missions.kind.RECOVERY_CHECK_IN": "Check-in hồi phục",
    "missions.kind.LOG_BREAKFAST": "Ghi bữa sáng",
    "missions.kind.LOG_LUNCH": "Ghi bữa trưa",
    "missions.kind.LOG_DINNER": "Ghi bữa tối",
    "missions.kind.LOG_ALL_MEALS": "Ghi đủ 3 bữa",
    "missions.kind.CALORIE_TARGET": "Đúng mục tiêu calo",
    "missions.kind.PROTEIN_TARGET": "Đủ protein",
    "missions.kind.VEGETABLES_TWICE": "Ăn rau 2 bữa",
    "missions.kind.WATER_TARGET": "Uống đủ nước",
    "missions.kind.WORKOUT_COMPLETE": "Hoàn thành buổi tập hôm nay",
    "missions.kind.WORKOUT_MINUTES": "Tập {target} phút",
    "missions.kind.MOBILITY": "10 phút kéo giãn",
    "missions.kind.STEPS": "Đi {target} bước",
    "missions.kind.SLEEP_TARGET": "Ngủ đủ {target} giờ",
    "missions.kind.RECORD_WEIGHT": "Ghi cân nặng",
    "missions.kind.REST_DAY": "Nghỉ ngơi theo kế hoạch",
    "missions.unit.COUNT": "lần",
    "missions.unit.MINUTES": "phút",
    "missions.unit.STEPS": "bước",
    "missions.unit.GRAMS": "g",
    "missions.unit.KCAL": "kcal",
    "missions.unit.MILLILITERS": "ml",
    "missions.unit.HOURS": "giờ",
    "missions.freeze.title": "❄️ Đã dùng lượt bảo vệ chuỗi",
    "missions.freeze.available": "❄️ Bạn có {count} lần bảo vệ chuỗi",
    "missions.calendar.title": "LỊCH SỬ CHUỖI NGÀY",
    "missions.calendar.completed": "Hoàn thành",
    "missions.calendar.protected": "Được bảo vệ",
    "missions.calendar.missed": "Bỏ lỡ",
    "missions.calendar.pending": "Chưa có dữ liệu",
    "missions.calendar.future": "Chưa tới",
    "missions.calendar.day": "{earned} XP",
    "missions.perfectDay": "✨ NGÀY HOÀN HẢO",
    "missions.milestone": "🔥 {days} NGÀY",
    "missions.milestone.reached": "Bạn đã giữ chuỗi {days} ngày liên tục.",
    "missions.level": "Cấp {level} · {title}",
    "missions.level.BEGINNER": "Người mới",
    "missions.level.CONSISTENT": "Đều đặn",
    "missions.level.ACTIVE": "Năng động",
    "missions.level.DEDICATED": "Kiên trì",
    "missions.level.ATHLETE": "Vận động viên",
    "missions.level.ELITE": "Cấp cao",
  },
  en: {
    "missions.title": "Today's missions",
    "missions.loading": "Loading the missions...",
    "missions.loadFailed": "The missions could not be loaded",
    "missions.empty":
      "There are no missions yet. Finish the questionnaire so AIVO can plan your day.",
    "missions.streak": "{days}-day streak",
    "missions.streak.none": "No streak yet",
    "missions.streak.title": "Day streak",
    "missions.streak.unit": "days in a row",
    "missions.streak.days": "{days} days",
    "missions.share": "Share my streak",
    "missions.shareMessage":
      "I've kept a {days}-day streak with AIVO. Try it with me: {url}",
    "missions.shareCopied": "Invite copied.",
    "missions.shareFailed": "Sharing did not work. Please try again.",
    "missions.goal.title": "TODAY'S GOAL",
    "missions.goal.progress": "{earned} / {required} XP",
    "missions.goal.complete": "🔥 DAILY GOAL COMPLETE",
    "missions.goal.missionsLeft":
      "{count} missions pending. Completing some of them reaches today's goal.",
    "missions.goal.xpLeft": "{xp} XP left to reach today's goal.",
    "missions.goal.xpLeftMissions":
      "{xp} XP left to reach today's goal, as few as {count} more missions.",
    "missions.goal.oneMissionLeft": "One mission left to keep your streak alive.",
    "missions.mission.completed": "✓ {title}",
    "missions.mission.pending": "○ {title}",
    "missions.mission.progress": "{current} / {target} {unit}",
    "missions.mission.xp": "+{xp} XP",
    "missions.mission.manual": "Tap to complete",
    "missions.mission.done": "Completed",
    "missions.kind.MORNING_CHECK_IN": "Morning check-in",
    "missions.kind.EVENING_CHECK_IN": "Evening check-in",
    "missions.kind.RECOVERY_CHECK_IN": "Recovery check-in",
    "missions.kind.LOG_BREAKFAST": "Log breakfast",
    "missions.kind.LOG_LUNCH": "Log lunch",
    "missions.kind.LOG_DINNER": "Log dinner",
    "missions.kind.LOG_ALL_MEALS": "Log all three meals",
    "missions.kind.CALORIE_TARGET": "Stay within the calorie target",
    "missions.kind.PROTEIN_TARGET": "Reach the protein target",
    "missions.kind.VEGETABLES_TWICE": "Eat vegetables twice",
    "missions.kind.WATER_TARGET": "Drink the water target",
    "missions.kind.WORKOUT_COMPLETE": "Complete today's workout",
    "missions.kind.WORKOUT_MINUTES": "Train for {target} minutes",
    "missions.kind.MOBILITY": "10 minutes of mobility",
    "missions.kind.STEPS": "Walk {target} steps",
    "missions.kind.SLEEP_TARGET": "Sleep at least {target} hours",
    "missions.kind.RECORD_WEIGHT": "Record your weight",
    "missions.kind.REST_DAY": "Take the planned rest day",
    "missions.unit.COUNT": "times",
    "missions.unit.MINUTES": "min",
    "missions.unit.STEPS": "steps",
    "missions.unit.GRAMS": "g",
    "missions.unit.KCAL": "kcal",
    "missions.unit.MILLILITERS": "ml",
    "missions.unit.HOURS": "h",
    "missions.freeze.title": "❄️ STREAK FREEZE USED",
    "missions.freeze.available": "❄️ You have {count} streak freezes",
    "missions.calendar.title": "STREAK HISTORY",
    "missions.calendar.completed": "Completed",
    "missions.calendar.protected": "Protected",
    "missions.calendar.missed": "Missed",
    "missions.calendar.pending": "No data",
    "missions.calendar.future": "Upcoming",
    "missions.calendar.day": "{earned} XP",
    "missions.perfectDay": "✨ PERFECT DAY",
    "missions.milestone": "🔥 {days} DAYS",
    "missions.milestone.reached":
      "You kept your streak for {days} consecutive days.",
    "missions.level": "Level {level} · {title}",
    "missions.level.BEGINNER": "Beginner",
    "missions.level.CONSISTENT": "Consistent",
    "missions.level.ACTIVE": "Active",
    "missions.level.DEDICATED": "Dedicated",
    "missions.level.ATHLETE": "Athlete",
    "missions.level.ELITE": "Elite",
  },
} satisfies { vi: Record<string, string>; en: Record<string, string> };

/**
 * The key of the title of a mission.
 *
 * The key is built from the kind of the mission, so the dictionary stays the
 * only place where the copy of a mission lives.
 */
export function missionKindKey(kind: string): TranslationKey {
  return `missions.kind.${kind}` as TranslationKey;
}

/**
 * The key of the title of a level.
 */
export function missionLevelTitleKey(title: string): TranslationKey {
  return `missions.level.${title}` as TranslationKey;
}

/**
 * The key of the state of a day of the calendar.
 *
 * The state is a fact of the domain, so the dictionary stays the only place
 * where the copy of a day lives.
 */
export function streakDayStateKey(state: string): TranslationKey {
  return `missions.calendar.${state.toLowerCase()}` as TranslationKey;
}
