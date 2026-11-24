/**
 * The copy of the Plan workspace of the Web app.
 *
 * The Plan is the workspace of the day: the timeline of the activities, the
 * four metrics that say where the day stands, the conflict the engine found
 * and the week ahead. The copy lives in its own module, so the words of the
 * desktop layout never mix with the words of the mobile layout and neither
 * of them drifts away.
 *
 * Every number the workspace shows comes from the server. The dictionary only
 * names the blocks, the states and the units, so a screen never invents a
 * metric and never writes a sentence of its own.
 *
 * The labels of the fields the workspace shares with the schedule screens
 * stay in the dictionary of the schedule: the form of the Plan and the form
 * of the calendar ask for the same thing, so they use the same words.
 */
export const webPlan = {
  vi: {
    "web.plan.eyebrow": "AIVO Intelligence Core",
    "web.plan.title": "Kế hoạch hành động",
    "web.plan.subtitle":
      "Lộ trình hôm nay và nhịp độ tuần tự động cân chỉnh theo mục tiêu, lịch rảnh và thói quen của bạn.",
    "web.plan.schedulerActive": "Bộ lập lịch AI đang chạy",
    "web.plan.addActivity": "Thêm hoạt động mới",
    "web.plan.sections": "Các mục của kế hoạch",
    "web.plan.metric.progress": "Tiến độ hôm nay",
    "web.plan.metric.progressValue": "{completed} / {total}",
    "web.plan.metric.energy": "Năng lượng",
    "web.plan.metric.energyValue": "{consumed} / {target} kcal",
    "web.plan.metric.energyBurned": "Đốt {burned} kcal",
    "web.plan.metric.activeMinutes": "Vận động chủ động",
    "web.plan.metric.activeMinutesValue": "{minutes} phút",
    "web.plan.metric.discipline": "Kỷ luật lối sống",
    "web.plan.metric.disciplineValue": "{days} ngày liên tục",
    "web.plan.conflict.title": "Xung đột lịch trình được phát hiện",
    "web.plan.conflict.window": "({start} – {end})",
    "web.plan.conflict.priority": "Độ ưu tiên cao",
    "web.plan.conflict.resolve": "Xem cách sửa",
    "web.plan.timeline.title": "Dòng thời gian hôm nay",
    "web.plan.timeline.empty": "Hôm nay chưa có hoạt động nào.",
    "web.plan.timeline.filter.all": "Tất cả",
    "web.plan.timeline.filter.todo": "Chưa xong",
    "web.plan.timeline.filter.done": "Đã hoàn thành",
    "web.plan.timeline.count": "{count}",
    "web.plan.week.title": "Tổng quan tuần này",
    "web.plan.week.workouts": "Buổi tập",
    "web.plan.week.recovery": "Hồi phục",
    "web.plan.week.items": "Tổng hoạt động",
    "web.plan.week.completed": "Đã hoàn thành",
    "web.plan.week.workload": "Phân bổ mật độ tải theo ngày",
    "web.plan.week.workloadHint": "Số hoạt động của mỗi ngày trong tuần.",
    "web.plan.week.empty": "Tuần này chưa có hoạt động nào.",
    "web.plan.nutrition.title": "Dinh dưỡng & năng lượng",
    "web.plan.nutrition.open": "Mở nhật ký dinh dưỡng",
    "web.plan.nutrition.missing": "Chưa có mục tiêu dinh dưỡng cho hôm nay.",
    "web.plan.quickAdd.title": "Thêm hoạt động vào lịch",
    "web.plan.quickAdd.hint":
      "AIVO tự động phát hiện xung đột và phân bổ vào khung giờ trống hợp lý nhất cho bạn.",
    "web.plan.preferences.title": "Tùy biến lịch trình",
    "web.plan.preferences.hint":
      "Khung giờ rảnh, nhịp sinh học và thời gian bữa ăn của bạn.",
    "web.plan.preferences.open": "Mở tùy chọn lịch",
    "web.plan.preferences.restDayNone": "Chưa chọn",
  },
  en: {
    "web.plan.eyebrow": "AIVO Intelligence Core",
    "web.plan.title": "Action plan",
    "web.plan.subtitle":
      "Today's roadmap and the pace of the week, adjusted to your goals, your free time and your habits.",
    "web.plan.schedulerActive": "AI scheduler active",
    "web.plan.addActivity": "Add a new activity",
    "web.plan.sections": "The sections of the plan",
    "web.plan.metric.progress": "Progress today",
    "web.plan.metric.progressValue": "{completed} / {total}",
    "web.plan.metric.energy": "Energy",
    "web.plan.metric.energyValue": "{consumed} / {target} kcal",
    "web.plan.metric.energyBurned": "{burned} kcal burned",
    "web.plan.metric.activeMinutes": "Active minutes",
    "web.plan.metric.activeMinutesValue": "{minutes} min",
    "web.plan.metric.discipline": "Lifestyle discipline",
    "web.plan.metric.disciplineValue": "{days} days in a row",
    "web.plan.conflict.title": "A schedule collision was found",
    "web.plan.conflict.window": "({start} – {end})",
    "web.plan.conflict.priority": "High priority",
    "web.plan.conflict.resolve": "See how to fix it",
    "web.plan.timeline.title": "Today's timeline",
    "web.plan.timeline.empty": "There is nothing planned today yet.",
    "web.plan.timeline.filter.all": "All",
    "web.plan.timeline.filter.todo": "To do",
    "web.plan.timeline.filter.done": "Completed",
    "web.plan.timeline.count": "{count}",
    "web.plan.week.title": "This week at a glance",
    "web.plan.week.workouts": "Sessions",
    "web.plan.week.recovery": "Recovery",
    "web.plan.week.items": "Activities",
    "web.plan.week.completed": "Completed",
    "web.plan.week.workload": "Workload per day",
    "web.plan.week.workloadHint": "The number of activities of every day of the week.",
    "web.plan.week.empty": "This week carries no activity yet.",
    "web.plan.nutrition.title": "Nutrition & energy",
    "web.plan.nutrition.open": "Open the nutrition diary",
    "web.plan.nutrition.missing": "There is no nutrition target for today yet.",
    "web.plan.quickAdd.title": "Add an activity to the schedule",
    "web.plan.quickAdd.hint":
      "AIVO finds the conflicts on its own and places the activity in the most sensible free window for you.",
    "web.plan.preferences.title": "Tune your schedule",
    "web.plan.preferences.hint":
      "Your free windows, your biological rhythm and your meal times.",
    "web.plan.preferences.open": "Open the schedule options",
    "web.plan.preferences.restDayNone": "Not chosen",
  },
} as const;
