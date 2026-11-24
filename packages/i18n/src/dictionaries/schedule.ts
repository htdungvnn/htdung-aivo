import type {
  ScheduleItemStatus,
  ScheduleItemType,
  SchedulePriority,
  ScheduleReason,
} from "@aivo/types";

import type { TranslationKey } from "./index";

/**
 * The schedule copy of AIVO.
 *
 * The schedule is the orchestration layer of AIVO: it decides what the user
 * does, when they do it and why. The copy explains without accusing: a
 * missed activity is an activity that was missed, never a failure.
 *
 * The server sends the kind of an activity, the status of the activity, the
 * reason of its place and the numbers it is based on. The dictionary turns
 * them into a sentence in the language of the visitor, so the copy of the
 * schedule exists in exactly one place.
 */
export const schedule = {
  vi: {
    "schedule.today.title": "Hôm nay",
    "schedule.week.title": "Tuần này",
    "schedule.loading": "Đang tải lịch...",
    "schedule.loadFailed": "Không tải được lịch",
    "schedule.retry": "Thử lại",
    "schedule.empty.title": "Cùng lập lịch cho bạn",
    "schedule.empty.description":
      "AIVO cần thêm vài thông tin trước khi lên lịch cho bạn.",
    "schedule.empty.cta": "Tiếp tục thiết lập",
    "schedule.empty.hint":
      "Lịch được tạo từ mục tiêu, thời gian rảnh và thói quen của bạn.",
    "schedule.day.0": "Thứ hai",
    "schedule.day.1": "Thứ ba",
    "schedule.day.2": "Thứ tư",
    "schedule.day.3": "Thứ năm",
    "schedule.day.4": "Thứ sáu",
    "schedule.day.5": "Thứ bảy",
    "schedule.day.6": "Chủ nhật",
    "schedule.dayShort.0": "T2",
    "schedule.dayShort.1": "T3",
    "schedule.dayShort.2": "T4",
    "schedule.dayShort.3": "T5",
    "schedule.dayShort.4": "T6",
    "schedule.dayShort.5": "T7",
    "schedule.dayShort.6": "CN",
    "schedule.week.range": "Tuần {from} – {to}",
    "schedule.week.previous": "Tuần trước",
    "schedule.week.next": "Tuần sau",
    "schedule.week.summary.title": "Tổng quan tuần",
    "schedule.week.summary.workouts": "Buổi tập",
    "schedule.week.summary.workoutsValue": "{completed} / {total} buổi",
    "schedule.week.summary.recovery": "Buổi hồi phục",
    "schedule.week.summary.sleep": "Ngủ trung bình",
    "schedule.week.summary.totalItems": "Hoạt động",
    "schedule.week.summary.totalItemsValue": "{count} hoạt động",
    "schedule.week.summary.completed": "Đã hoàn thành",
    "schedule.week.empty": "Tuần này chưa có hoạt động nào.",
    "schedule.today.summary": "{completed} / {total} hoạt động đã xong",
    "schedule.today.remaining": "Còn {count} hoạt động",
    "schedule.today.onTrack": "Bạn đang đi đúng kế hoạch hôm nay.",
    "schedule.today.trainMinutes": "{minutes} phút tập",
    "schedule.today.missed": "{count} hoạt động đã bỏ lỡ",
    "schedule.today.empty": "Hôm nay chưa có hoạt động nào.",
    "schedule.item.workout": "Buổi tập",
    "schedule.item.hydration": "Uống nước",
    "schedule.item.meal.breakfast": "Bữa sáng",
    "schedule.item.meal.lunch": "Bữa trưa",
    "schedule.item.meal.dinner": "Bữa tối",
    "schedule.item.recovery": "Buổi hồi phục",
    "schedule.item.walk": "Đi bộ",
    "schedule.item.windDown": "Thư giãn trước khi ngủ",
    "schedule.item.sleep": "Mục tiêu ngủ",
    "schedule.item.mission": "Nhiệm vụ",
    "schedule.item.coach": "Buổi với trợ lý AI",
    "schedule.item.habit": "Thói quen",
    "schedule.item.other": "Hoạt động",
    "schedule.item.duration": "{minutes} phút",
    "schedule.item.type.WORKOUT": "Tập luyện",
    "schedule.item.type.MEAL": "Bữa ăn",
    "schedule.item.type.HYDRATION": "Uống nước",
    "schedule.item.type.SLEEP": "Ngủ",
    "schedule.item.type.RECOVERY": "Hồi phục",
    "schedule.item.type.WALK": "Đi bộ",
    "schedule.item.type.MISSION": "Nhiệm vụ",
    "schedule.item.type.COACH": "Trợ lý AI",
    "schedule.item.type.HABIT": "Thói quen",
    "schedule.item.type.OTHER": "Khác",
    "schedule.status.PLANNED": "Đã lên lịch",
    "schedule.status.IN_PROGRESS": "Đang thực hiện",
    "schedule.status.COMPLETED": "Đã hoàn thành",
    "schedule.status.SKIPPED": "Đã bỏ qua",
    "schedule.status.MISSED": "Đã bỏ lỡ",
    "schedule.status.RESCHEDULED": "Đã dời lịch",
    "schedule.status.CANCELLED": "Đã huỷ",
    "schedule.priority.LOW": "Thấp",
    "schedule.priority.NORMAL": "Bình thường",
    "schedule.priority.HIGH": "Cao",
    "schedule.priority.CRITICAL": "Rất cao",
    "schedule.reason.PREFERRED_WINDOW":
      "Đây là khung giờ bạn thường tập.",
    "schedule.reason.AVAILABILITY":
      "Hoạt động nằm trong khoảng thời gian bạn đang rảnh.",
    "schedule.reason.GOAL_TARGET": "Hoạt động phục vụ mục tiêu của bạn.",
    "schedule.reason.PLAN_TARGET": "Hoạt động nằm trong kế hoạch chuẩn của ngày.",
    "schedule.reason.RECOVERY_DAY":
      "Hôm nay là ngày nghỉ, cơ thể cần hồi phục.",
    "schedule.reason.RECOVERY_ADJUSTED":
      "Hôm nay bạn hồi phục kém hơn bình thường nên buổi tập được giảm nhẹ.",
    "schedule.reason.POST_WORKOUT":
      "Hoạt động này đặt sau buổi tập để cơ thể hấp thụ tốt nhất.",
    "schedule.reason.MOVEMENT":
      "Hoạt động giúp bạn cử động giữa các buổi tập.",
    "schedule.reason.USER_REQUEST": "Bạn đã tự thêm hoạt động này.",
    "schedule.action.start": "Bắt đầu",
    "schedule.action.complete": "Hoàn thành",
    "schedule.action.skip": "Bỏ qua",
    "schedule.action.reschedule": "Dời lịch",
    "schedule.action.edit": "Sửa",
    "schedule.action.move": "Dời lịch",
    "schedule.action.lock": "Ghim",
    "schedule.action.unlock": "Bỏ ghim",
    "schedule.action.accept": "Chấp nhận",
    "schedule.action.keepOriginal": "Giữ nguyên",
    "schedule.action.why": "Tại sao?",
    "schedule.action.whyLabel": "Vì sao hoạt động này ở đây?",
    "schedule.action.retry": "Thử lại",
    "schedule.action.viewDetails": "Chi tiết",
    "schedule.action.swapExercise": "Đổi bài",
    "schedule.action.swapExerciseLabel": "Đổi bài {name}",
    "schedule.swap.failed": "Chưa đổi được bài. Bạn thử lại nhé.",
    "schedule.session.title": "Bài tập",
    "schedule.session.warmUp": "Khởi động, giãn cơ",
    "schedule.session.reps": "{sets} hiệp × {reps} lần",
    "schedule.session.hold": "{sets} hiệp × giữ {seconds} giây",
    "schedule.session.minutes": "{minutes} phút",
    "schedule.session.calories": "Ước tính đốt khoảng {kcal} kcal",
    "schedule.today.caloriesBurned": "Hôm nay dự kiến đốt khoảng {kcal} kcal",
    "schedule.energy.summary": "Đã ăn {consumed} / {target} kcal · còn {remaining} kcal",
    "schedule.meal.suggestion": "Gợi ý: {name}",
    "schedule.meal.nutrition": "{kcal} kcal · {protein} g protein",
    "schedule.meal.estimate": "Ước tính bởi AI",
    "schedule.action.swapMeal": "Đổi món",
    "schedule.action.swapMealLabel": "Đổi món {name}",
    "schedule.meal.swapFailed": "Chưa có món khác phù hợp. Bạn thử lại sau nhé.",
    "schedule.locked.badge": "Đã ghim",
    "schedule.locked.hint": "Hoạt động đã ghim không tự dời lịch.",
    "schedule.suggestion.title": "Gợi ý của AIVO",
    "schedule.suggestion.description":
      "Khung giờ trống gần nhất cho hoạt động này là {start} – {end}.",
    "schedule.suggestion.accept": "Dời sang khung này",
    "schedule.suggestion.none":
      "Chưa có khung giờ trống phù hợp. Hãy thử một ngày khác.",
    "schedule.conflict.title": "Xung đột lịch",
    "schedule.conflict.description":
      "Hoạt động này trùng với một hoạt động khác ({start} – {end}).",
    "schedule.conflict.count": "{count} xung đột trong ngày",
    "schedule.conflict.resolve": "Xử lý xung đột",
    "schedule.skip.title": "Vì sao bạn bỏ qua?",
    "schedule.skip.BUSY": "Tôi đang bận",
    "schedule.skip.TIRED": "Tôi đang mệt",
    "schedule.skip.SORE": "Tôi bị đau cơ",
    "schedule.skip.UNMOTIVATED": "Tôi không muốn tập",
    "schedule.skip.OTHER": "Lý do khác",
    "schedule.skip.submitted": "Đã ghi nhận lý do bỏ qua.",
    "schedule.skip.confirmTitle": "Bỏ qua buổi tập?",
    "schedule.skip.confirmWarning":
      "Bạn sẽ nhận buổi tập nhẹ thay cho buổi tập hôm nay.",
    "schedule.skip.confirmPlain": "Hoạt động này sẽ được đánh dấu là đã bỏ qua.",
    "schedule.skip.confirm": "Bỏ qua",
    "schedule.skip.cancel": "Giữ nguyên",
    "schedule.skip.undo": "Hoàn tác",
    "schedule.missed.title": "Bạn đã bỏ lỡ hoạt động này",
    "schedule.missed.description":
      "Bạn muốn dời hoạt động này sang khung giờ trống tiếp theo?",
    "schedule.missed.move": "Dời hoạt động",
    "schedule.missed.skip": "Giữ nguyên",
    "schedule.insight.title": "NHẬN XÉT CỦA AIVO",
    "schedule.insight.askCoach": "Hỏi trợ lý AI",
    "schedule.preferences.title": "Tùy chọn lịch",
    "schedule.preferences.availability": "Khoảng thời gian rảnh",
    "schedule.preferences.availabilityHint":
      "AIVO chỉ lên lịch trong những khung giờ này.",
    "schedule.preferences.preferredWorkoutTime": "Thời điểm bạn thích tập",
    "schedule.preferences.workoutDuration": "Thời lượng buổi tập",
    "schedule.preferences.workoutsPerWeek": "Số buổi tập mỗi tuần",
    "schedule.preferences.preferredRestDay": "Ngày nghỉ",
    "schedule.preferences.wakeUpTime": "Giờ thức dậy",
    "schedule.preferences.sleepTime": "Giờ đi ngủ",
    "schedule.preferences.mealTimes": "Giờ các bữa ăn",
    "schedule.preferences.breakfast": "Bữa sáng",
    "schedule.preferences.lunch": "Bữa trưa",
    "schedule.preferences.dinner": "Bữa tối",
    "schedule.preferences.timezone": "Múi giờ",
    "schedule.preferences.saved": "Đã lưu tùy chọn lịch",
    "schedule.preferences.saveFailed": "Không lưu được tùy chọn lịch",
    "schedule.preferences.none": "Không có",
    "schedule.preferences.addWindow": "Thêm khung giờ",
    "schedule.preferences.removeWindow": "Bỏ khung giờ này",
    "schedule.preferences.windowStart": "Bắt đầu",
    "schedule.preferences.windowEnd": "Kết thúc",
    "schedule.add.title": "Thêm hoạt động",
    "schedule.add.description":
      "AIVO sẽ kiểm tra xung đột và gợi ý khung giờ trống nếu cần.",
    "schedule.add.name": "Tên hoạt động",
    "schedule.add.namePlaceholder": "Ví dụ: Đi bộ buổi tối",
    "schedule.add.kind": "Loại hoạt động",
    "schedule.add.start": "Bắt đầu",
    "schedule.add.duration": "Thời lượng (phút)",
    "schedule.add.submit": "Thêm vào lịch",
    "schedule.add.submitting": "Đang thêm...",
    "schedule.add.added": "Đã thêm hoạt động vào lịch.",
    "schedule.add.failed": "Không thêm được hoạt động",
    "schedule.add.cancel": "Huỷ",
    "schedule.move.title": "Dời hoạt động",
    "schedule.move.description": "Chọn ngày và khung giờ mới.",
    "schedule.move.day": "Ngày",
    "schedule.move.submit": "Dời lịch",
    "schedule.move.moved": "Đã dời hoạt động.",
    "schedule.move.failed": "Không dời được hoạt động",
    "schedule.calendar.title": "Lịch của tôi",
    "schedule.preferences.workoutTime.MORNING": "Buổi sáng",
    "schedule.preferences.workoutTime.AFTERNOON": "Buổi chiều",
    "schedule.preferences.workoutTime.EVENING": "Buổi tối",
    "schedule.preferences.workoutTime.NO_PREFERENCE": "Không ưu tiên",
    "schedule.a11y.item": "{title}, {start} đến {end}, {status}",
    "schedule.a11y.conflict": "Xung đột lịch lúc {start}",
    "schedule.a11y.locked": "Hoạt động đã ghim",
    "schedule.a11y.summary": "Tóm tắt ngày: {completed} hoàn thành, {missed} bỏ lỡ",
  },
  en: {
    "schedule.today.title": "Today",
    "schedule.week.title": "This week",
    "schedule.loading": "Loading the schedule...",
    "schedule.loadFailed": "The schedule could not be loaded",
    "schedule.retry": "Try again",
    "schedule.empty.title": "Let's build your schedule",
    "schedule.empty.description":
      "AIVO needs a few things before it can plan your day.",
    "schedule.empty.cta": "Continue the setup",
    "schedule.empty.hint":
      "The schedule is built from your goals, your free time and your habits.",
    "schedule.day.0": "Monday",
    "schedule.day.1": "Tuesday",
    "schedule.day.2": "Wednesday",
    "schedule.day.3": "Thursday",
    "schedule.day.4": "Friday",
    "schedule.day.5": "Saturday",
    "schedule.day.6": "Sunday",
    "schedule.dayShort.0": "Mon",
    "schedule.dayShort.1": "Tue",
    "schedule.dayShort.2": "Wed",
    "schedule.dayShort.3": "Thu",
    "schedule.dayShort.4": "Fri",
    "schedule.dayShort.5": "Sat",
    "schedule.dayShort.6": "Sun",
    "schedule.week.range": "Week of {from} – {to}",
    "schedule.week.previous": "Previous week",
    "schedule.week.next": "Next week",
    "schedule.week.summary.title": "This week",
    "schedule.week.summary.workouts": "Workouts",
    "schedule.week.summary.workoutsValue": "{completed} / {total} sessions",
    "schedule.week.summary.recovery": "Recovery sessions",
    "schedule.week.summary.sleep": "Average sleep",
    "schedule.week.summary.totalItems": "Activities",
    "schedule.week.summary.totalItemsValue": "{count} activities",
    "schedule.week.summary.completed": "Completed",
    "schedule.week.empty": "There is no activity in this week yet.",
    "schedule.today.summary": "{completed} / {total} activities done",
    "schedule.today.remaining": "{count} activities left",
    "schedule.today.onTrack": "You are on track today.",
    "schedule.today.trainMinutes": "{minutes} minutes of training",
    "schedule.today.missed": "{count} activities were missed",
    "schedule.today.empty": "There is no activity today yet.",
    "schedule.item.workout": "Training session",
    "schedule.item.hydration": "Hydration",
    "schedule.item.meal.breakfast": "Breakfast",
    "schedule.item.meal.lunch": "Lunch",
    "schedule.item.meal.dinner": "Dinner",
    "schedule.item.recovery": "Recovery session",
    "schedule.item.walk": "Walk",
    "schedule.item.windDown": "Wind down",
    "schedule.item.sleep": "Sleep target",
    "schedule.item.mission": "Mission",
    "schedule.item.coach": "AI Coach session",
    "schedule.item.habit": "Habit",
    "schedule.item.other": "Activity",
    "schedule.item.duration": "{minutes} min",
    "schedule.item.type.WORKOUT": "Workout",
    "schedule.item.type.MEAL": "Meal",
    "schedule.item.type.HYDRATION": "Hydration",
    "schedule.item.type.SLEEP": "Sleep",
    "schedule.item.type.RECOVERY": "Recovery",
    "schedule.item.type.WALK": "Walk",
    "schedule.item.type.MISSION": "Mission",
    "schedule.item.type.COACH": "AI Coach",
    "schedule.item.type.HABIT": "Habit",
    "schedule.item.type.OTHER": "Other",
    "schedule.status.PLANNED": "Planned",
    "schedule.status.IN_PROGRESS": "In progress",
    "schedule.status.COMPLETED": "Completed",
    "schedule.status.SKIPPED": "Skipped",
    "schedule.status.MISSED": "Missed",
    "schedule.status.RESCHEDULED": "Rescheduled",
    "schedule.status.CANCELLED": "Cancelled",
    "schedule.priority.LOW": "Low",
    "schedule.priority.NORMAL": "Normal",
    "schedule.priority.HIGH": "High",
    "schedule.priority.CRITICAL": "Critical",
    "schedule.reason.PREFERRED_WINDOW":
      "This is the window you usually train in.",
    "schedule.reason.AVAILABILITY":
      "The activity sits inside a window you are free.",
    "schedule.reason.GOAL_TARGET": "The activity supports your goal.",
    "schedule.reason.PLAN_TARGET":
      "The activity is part of the standard plan of the day.",
    "schedule.reason.RECOVERY_DAY":
      "Today is a rest day, your body needs to recover.",
    "schedule.reason.RECOVERY_ADJUSTED":
      "Your recovery is lower than usual today, so the session is lighter.",
    "schedule.reason.POST_WORKOUT":
      "The activity comes after the workout, when your body absorbs it best.",
    "schedule.reason.MOVEMENT":
      "The activity keeps you moving between your sessions.",
    "schedule.reason.USER_REQUEST": "You added this activity yourself.",
    "schedule.action.start": "Start",
    "schedule.action.complete": "Complete",
    "schedule.action.skip": "Skip",
    "schedule.action.reschedule": "Reschedule",
    "schedule.action.edit": "Edit",
    "schedule.action.move": "Move",
    "schedule.action.lock": "Pin",
    "schedule.action.unlock": "Unpin",
    "schedule.action.accept": "Accept",
    "schedule.action.keepOriginal": "Keep the original",
    "schedule.action.why": "Why?",
    "schedule.action.whyLabel": "Why this activity sits here",
    "schedule.action.retry": "Try again",
    "schedule.action.viewDetails": "Details",
    "schedule.action.swapExercise": "Swap",
    "schedule.action.swapExerciseLabel": "Swap {name}",
    "schedule.swap.failed": "Could not swap the exercise. Please try again.",
    "schedule.session.title": "Exercises",
    "schedule.session.warmUp": "Warm-up and stretching",
    "schedule.session.reps": "{sets} sets × {reps} reps",
    "schedule.session.hold": "{sets} sets × {seconds} s hold",
    "schedule.session.minutes": "{minutes} min",
    "schedule.session.calories": "About {kcal} kcal burned (estimate)",
    "schedule.today.caloriesBurned": "About {kcal} kcal planned to burn today",
    "schedule.energy.summary": "Eaten {consumed} / {target} kcal · {remaining} kcal left",
    "schedule.meal.suggestion": "Suggested: {name}",
    "schedule.meal.nutrition": "{kcal} kcal · {protein} g protein",
    "schedule.meal.estimate": "AI estimate",
    "schedule.action.swapMeal": "Swap dish",
    "schedule.action.swapMealLabel": "Swap {name}",
    "schedule.meal.swapFailed": "No other dish fits yet. Please try again later.",
    "schedule.locked.badge": "Pinned",
    "schedule.locked.hint": "A pinned activity never moves on its own.",
    "schedule.suggestion.title": "AIVO's suggestion",
    "schedule.suggestion.description":
      "The next free window for this activity is {start} – {end}.",
    "schedule.suggestion.accept": "Move to this window",
    "schedule.suggestion.none":
      "There is no free window that fits. Try another day.",
    "schedule.conflict.title": "Schedule conflict",
    "schedule.conflict.description":
      "This activity overlaps another one ({start} – {end}).",
    "schedule.conflict.count": "{count} conflicts today",
    "schedule.conflict.resolve": "Resolve the conflict",
    "schedule.skip.title": "Why are you skipping it?",
    "schedule.skip.BUSY": "I am busy",
    "schedule.skip.TIRED": "I am tired",
    "schedule.skip.SORE": "I am sore",
    "schedule.skip.UNMOTIVATED": "I am not motivated",
    "schedule.skip.OTHER": "Another reason",
    "schedule.skip.submitted": "Your reason has been saved.",
    "schedule.skip.confirmTitle": "Skip the workout?",
    "schedule.skip.confirmWarning":
      "You will get a light session in place of today's workout.",
    "schedule.skip.confirmPlain": "This activity will be marked as skipped.",
    "schedule.skip.confirm": "Skip",
    "schedule.skip.cancel": "Keep it",
    "schedule.skip.undo": "Undo",
    "schedule.missed.title": "You missed this activity",
    "schedule.missed.description":
      "Do you want to move it to the next free window?",
    "schedule.missed.move": "Move the activity",
    "schedule.missed.skip": "Keep it as it is",
    "schedule.insight.title": "AIVO INSIGHT",
    "schedule.insight.askCoach": "Ask the AI Coach",
    "schedule.preferences.title": "Schedule preferences",
    "schedule.preferences.availability": "Free windows",
    "schedule.preferences.availabilityHint":
      "AIVO only schedules activities inside these windows.",
    "schedule.preferences.preferredWorkoutTime": "Preferred training time",
    "schedule.preferences.workoutDuration": "Length of a session",
    "schedule.preferences.workoutsPerWeek": "Sessions per week",
    "schedule.preferences.preferredRestDay": "Rest day",
    "schedule.preferences.wakeUpTime": "Wake-up time",
    "schedule.preferences.sleepTime": "Bedtime",
    "schedule.preferences.mealTimes": "Meal times",
    "schedule.preferences.breakfast": "Breakfast",
    "schedule.preferences.lunch": "Lunch",
    "schedule.preferences.dinner": "Dinner",
    "schedule.preferences.timezone": "Timezone",
    "schedule.preferences.saved": "The schedule preferences are saved",
    "schedule.preferences.saveFailed":
      "The schedule preferences could not be saved",
    "schedule.preferences.none": "None",
    "schedule.preferences.addWindow": "Add a window",
    "schedule.preferences.removeWindow": "Remove this window",
    "schedule.preferences.windowStart": "Start",
    "schedule.preferences.windowEnd": "End",
    "schedule.add.title": "Add an activity",
    "schedule.add.description":
      "AIVO checks the conflicts and suggests a free window when it needs one.",
    "schedule.add.name": "Activity name",
    "schedule.add.namePlaceholder": "For example: an evening walk",
    "schedule.add.kind": "Kind of activity",
    "schedule.add.start": "Start",
    "schedule.add.duration": "Length in minutes",
    "schedule.add.submit": "Add to the schedule",
    "schedule.add.submitting": "Adding...",
    "schedule.add.added": "The activity has been added to the schedule.",
    "schedule.add.failed": "The activity could not be added",
    "schedule.add.cancel": "Cancel",
    "schedule.move.title": "Move the activity",
    "schedule.move.description": "Pick the new day and the new window.",
    "schedule.move.day": "Day",
    "schedule.move.submit": "Move it",
    "schedule.move.moved": "The activity has been moved.",
    "schedule.move.failed": "The activity could not be moved",
    "schedule.calendar.title": "My schedule",
    "schedule.preferences.workoutTime.MORNING": "Morning",
    "schedule.preferences.workoutTime.AFTERNOON": "Afternoon",
    "schedule.preferences.workoutTime.EVENING": "Evening",
    "schedule.preferences.workoutTime.NO_PREFERENCE": "No preference",
    "schedule.a11y.item": "{title}, {start} to {end}, {status}",
    "schedule.a11y.conflict": "Schedule conflict at {start}",
    "schedule.a11y.locked": "Pinned activity",
    "schedule.a11y.summary": "Summary of the day: {completed} done, {missed} missed",
  },
} satisfies { vi: Record<string, string>; en: Record<string, string> };

/**
 * The key of the label of the kind of an activity.
 */
export function scheduleItemTypeKey(type: ScheduleItemType): TranslationKey {
  return `schedule.item.type.${type}` as TranslationKey;
}

/**
 * The key of the label of the status of an activity.
 */
export function scheduleItemStatusKey(
  status: ScheduleItemStatus,
): TranslationKey {
  return `schedule.status.${status}` as TranslationKey;
}

/**
 * The key of the label of the priority of an activity.
 */
export function schedulePriorityKey(
  priority: SchedulePriority,
): TranslationKey {
  return `schedule.priority.${priority}` as TranslationKey;
}

/**
 * The key of the explanation of the place of an activity.
 */
export function scheduleReasonKey(reason: ScheduleReason): TranslationKey {
  return `schedule.reason.${reason}` as TranslationKey;
}

/**
 * The key of the label of a day of the week.
 *
 * The days of the week of AIVO start on Monday, so the index of the day is
 * the index of the key.
 */
export function scheduleDayKey(weekday: number): TranslationKey {
  return `schedule.day.${weekday}` as TranslationKey;
}

/**
 * The key of the label of a preferred moment of the day.
 */
export function scheduleWorkoutTimeKey(
  time: "MORNING" | "AFTERNOON" | "EVENING" | "NO_PREFERENCE",
): TranslationKey {
  return `schedule.preferences.workoutTime.${time}` as TranslationKey;
}

/**
 * The key of the short label of a day of the week.
 */
export function scheduleDayShortKey(weekday: number): TranslationKey {
  return `schedule.dayShort.${weekday}` as TranslationKey;
}

/**
 * The key of the label of a reason of a skip.
 */
export function scheduleSkipReasonKey(
  reason: "BUSY" | "TIRED" | "SORE" | "UNMOTIVATED" | "OTHER",
): TranslationKey {
  return `schedule.skip.${reason}` as TranslationKey;
}
