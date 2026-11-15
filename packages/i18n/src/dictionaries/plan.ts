/**
 * The plan destination copy of AIVO.
 *
 * The plan answers "what should I do?". Its copy names three things: the goal
 * of the day, the plan of the day and the streak. The plan of the day is
 * built by the server, so the dictionary only names the blocks and the states.
 */
export const plan = {
  vi: {
    "plan.title": "Kế hoạch",
    "plan.question": "Hôm nay bạn nên làm gì?",
    "plan.goal.title": "MỤC TIÊU HÔM NAY",
    "plan.goal.loading": "Đang tải mục tiêu...",
    "plan.goal.failed": "Không tải được mục tiêu hôm nay",
    "plan.goal.empty": "Chưa có mục tiêu cho hôm nay.",
    "plan.today.title": "KẾ HOẠCH HÔM NAY",
    "plan.today.subtitle": "AIVO lập kế hoạch này từ hồ sơ của bạn.",
    "plan.today.loading": "Đang lập kế hoạch...",
    "plan.today.failed": "Không lập được kế hoạch hôm nay",
    "plan.today.empty": "Hôm nay chưa có hoạt động nào. Bắt đầu bằng một bữa ăn hoặc một buổi tập.",
    "plan.today.open": "Xem kế hoạch đầy đủ",
    "plan.today.itemType.WORKOUT": "Tập luyện",
    "plan.today.itemType.MEAL": "Bữa ăn",
    "plan.today.itemType.HYDRATION": "Uống nước",
    "plan.today.itemType.SLEEP": "Ngủ",
    "plan.today.itemType.RECOVERY": "Hồi phục",
    "plan.today.itemType.WALK": "Đi bộ",
    "plan.today.itemType.MISSION": "Nhiệm vụ",
    "plan.today.itemType.COACH": "Huấn luyện viên",
    "plan.today.itemType.HABIT": "Thói quen",
    "plan.today.itemType.OTHER": "Khác",
    "plan.streak.title": "CHUỖI NGÀY",
    "plan.sections.title": "MỤC LỤC",
  },
  en: {
    "plan.title": "Plan",
    "plan.question": "What should you do today?",
    "plan.goal.title": "TODAY'S GOAL",
    "plan.goal.loading": "Loading your goal...",
    "plan.goal.failed": "We couldn't load today's goal",
    "plan.goal.empty": "There is no goal for today yet.",
    "plan.today.title": "TODAY'S PLAN",
    "plan.today.subtitle": "AIVO builds this plan from your profile.",
    "plan.today.loading": "Building the plan...",
    "plan.today.failed": "We couldn't build today's plan",
    "plan.today.empty":
      "There is nothing planned today yet. Start with one meal or one session.",
    "plan.today.open": "See the full plan",
    "plan.today.itemType.WORKOUT": "Workout",
    "plan.today.itemType.MEAL": "Meal",
    "plan.today.itemType.HYDRATION": "Water",
    "plan.today.itemType.SLEEP": "Sleep",
    "plan.today.itemType.RECOVERY": "Recovery",
    "plan.today.itemType.WALK": "Walk",
    "plan.today.itemType.MISSION": "Mission",
    "plan.today.itemType.COACH": "Coach",
    "plan.today.itemType.HABIT": "Habit",
    "plan.today.itemType.OTHER": "Other",
    "plan.streak.title": "DAY STREAK",
    "plan.sections.title": "SECTIONS",
  },
} as const;
