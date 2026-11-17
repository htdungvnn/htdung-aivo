/**
 * The dashboard screen copy of AIVO.
 *
 * The dashboard is the screen a user opens right after they sign in, so the
 * copy is short, concrete and calm. It states what the data shows and never
 * invents a number: a widget without data says so instead of showing a zero.
 *
 * The brief and the recommendations are written by the clients, not by the
 * server: the server sends the kind of the statement and the numbers it is
 * based on, and the dictionary turns them into a sentence in the language of
 * the visitor.
 */
export const dashboard = {
  vi: {
    "dashboard.title": "Bảng điều khiển",
    "dashboard.greeting": "Chào buổi sáng",
    "dashboard.loading": "Đang tải bảng điều khiển...",
    "dashboard.loadFailed": "Không tải được bảng điều khiển",
    "dashboard.period.7d": "7 ngày",
    "dashboard.period.30d": "30 ngày",
    "dashboard.period.3m": "3 tháng",
    "dashboard.period.1y": "1 năm",
    "dashboard.section.today": "HÔM NAY",
    "dashboard.section.progress": "TIẾN ĐỘ",
    "dashboard.section.activity": "VẬN ĐỘNG",
    "dashboard.section.nutrition": "DINH DƯỠNG",
    "dashboard.section.workout": "TẬP LUYỆN",
    "dashboard.section.brief": "TÓM TẮT",
    "dashboard.section.insights": "NHẬN XÉT",
    "dashboard.section.recommendations": "NÊN LÀM GÌ",
    "dashboard.card.activity": "Vận động",
    "dashboard.card.calories": "Calo",
    "dashboard.card.workout": "Tập luyện",
    "dashboard.card.nutrition": "Dinh dưỡng",
    "dashboard.card.steps": "Bước chân",
    "dashboard.card.stepGoal": "Mục tiêu",
    "dashboard.card.caloriesConsumed": "Đã ăn",
    "dashboard.card.caloriesRemaining": "Còn lại",
    "dashboard.card.caloriesTarget": "Mục tiêu",
    "dashboard.card.minutes": "Phút",
    "dashboard.card.sessions": "Buổi",
    "dashboard.card.protein": "Protein",
    "dashboard.card.carbohydrates": "Carb",
    "dashboard.card.fat": "Chất béo",
    "dashboard.score.title": "Điểm AIVO",
    "dashboard.score.hint": "Điểm huấn luyện, không phải chỉ số sức khoẻ.",
    "dashboard.goal.progress": "Tiến độ mục tiêu",
    "dashboard.body.title": "Cân nặng",
    "dashboard.body.change": "Thay đổi",
    "dashboard.body.metric.weight": "Cân nặng",
    "dashboard.body.metric.bmi": "Chỉ số BMI",
    "dashboard.body.metric.title": "CHỈ SỐ CƠ THỂ",
    "dashboard.activity.title": "Số buổi tập mỗi ngày",
    "dashboard.workout.title": "Số buổi tập mỗi tuần",
    "dashboard.workout.minutesThisWeek": "Phút tập trong tuần",
    "dashboard.workout.planned": "Kế hoạch",
    "dashboard.nutrition.title": "Calo mỗi ngày",
    "dashboard.nutrition.adherence": "Đúng calo",
    "dashboard.nutrition.proteinAdherence": "Đủ protein",
    "dashboard.missing": "Chưa có dữ liệu",
    "dashboard.empty": "Chưa có dữ liệu để hiển thị. Hãy ghi nhận cân nặng, bữa ăn và buổi tập.",
    "dashboard.steps.notTracked":
      "Chưa kết nối nguồn đếm bước. Mục tiêu mỗi ngày là {goal} bước.",
    "dashboard.steps.insufficient": "Chưa có dữ liệu bước chân hôm nay.",
    "dashboard.insights.empty": "Chưa có nhận xét nào.",
    "dashboard.brief.workout_consistency_up":
      "Bạn tập {current} buổi trong tuần này, nhiều hơn {previous} buổi tuần trước.",
    "dashboard.brief.workout_consistency_down":
      "Bạn tập {current} buổi trong tuần này, ít hơn {previous} buổi tuần trước.",
    "dashboard.brief.protein_below_target":
      "Bạn đủ protein trên {current}% ngày có ghi nhận.",
    "dashboard.brief.calorie_drift":
      "Bạn đúng calo trên {current}% ngày có ghi nhận.",
    "dashboard.brief.weight_towards_goal":
      "Bạn đã đi được {current}% đường tới mục tiêu cân nặng.",
    "dashboard.brief.recovery_recommended":
      "Cơ thể bạn đang cần nghỉ. Hôm nay nghỉ sẽ tốt hơn.",
    "dashboard.brief.nothing_logged":
      "Hôm nay bạn chưa ghi nhận gì. Một buổi tập hoặc một bữa ăn là đủ để bắt đầu.",
    "dashboard.action.start_workout": "Bắt đầu buổi tập",
    "dashboard.action.log_meal": "Ghi bữa ăn",
    "dashboard.action.add_protein": "Bổ sung thêm {current} g protein",
    "dashboard.action.ask_coach": "Hỏi huấn luyện viên",
    "dashboard.action.review_analysis": "Xem phân tích",
    "dashboard.action.open": "Mở",
    "dashboard.action.reason.start_workout":
      "Bạn còn {current} buổi trong kế hoạch tuần này.",
    "dashboard.action.reason.start_workout_unplanned":
      "Một buổi tập ngắn hôm nay giúp bạn giữ nhịp.",
    "dashboard.action.reason.log_meal": "Chưa có bữa ăn nào hôm nay.",
    "dashboard.action.reason.add_protein": "Còn thiếu {current} g protein so với mục tiêu.",
    "dashboard.action.reason.ask_coach": "Hỏi huấn luyện viên về kế hoạch của bạn.",
    "dashboard.action.reason.review_analysis": "Xem chi tiết tiến độ của bạn.",
    "mobile.dashboard.title": "Bảng điều khiển",
  },
  en: {
    "dashboard.title": "Dashboard",
    "dashboard.greeting": "Good morning",
    "dashboard.loading": "Loading your dashboard...",
    "dashboard.loadFailed": "Could not load your dashboard",
    "dashboard.period.7d": "7 days",
    "dashboard.period.30d": "30 days",
    "dashboard.period.3m": "3 months",
    "dashboard.period.1y": "1 year",
    "dashboard.section.today": "TODAY",
    "dashboard.section.progress": "PROGRESS",
    "dashboard.section.activity": "ACTIVITY",
    "dashboard.section.nutrition": "NUTRITION",
    "dashboard.section.workout": "WORKOUT",
    "dashboard.section.brief": "TODAY'S BRIEF",
    "dashboard.section.insights": "INSIGHTS",
    "dashboard.section.recommendations": "WHAT TO DO NEXT",
    "dashboard.card.activity": "Activity",
    "dashboard.card.calories": "Calories",
    "dashboard.card.workout": "Workout",
    "dashboard.card.nutrition": "Nutrition",
    "dashboard.card.steps": "Steps",
    "dashboard.card.stepGoal": "Goal",
    "dashboard.card.caloriesConsumed": "Consumed",
    "dashboard.card.caloriesRemaining": "Remaining",
    "dashboard.card.caloriesTarget": "Target",
    "dashboard.card.minutes": "Minutes",
    "dashboard.card.sessions": "Sessions",
    "dashboard.card.protein": "Protein",
    "dashboard.card.carbohydrates": "Carbs",
    "dashboard.card.fat": "Fat",
    "dashboard.score.title": "AIVO score",
    "dashboard.score.hint": "A coaching score, never a health measurement.",
    "dashboard.goal.progress": "Goal progress",
    "dashboard.body.title": "Weight",
    "dashboard.body.change": "Change",
    "dashboard.body.metric.weight": "Weight",
    "dashboard.body.metric.bmi": "BMI",
    "dashboard.body.metric.title": "BODY METRIC",
    "dashboard.activity.title": "Sessions per day",
    "dashboard.workout.title": "Sessions per week",
    "dashboard.workout.minutesThisWeek": "Minutes this week",
    "dashboard.workout.planned": "Planned",
    "dashboard.nutrition.title": "Calories per day",
    "dashboard.nutrition.adherence": "Calorie adherence",
    "dashboard.nutrition.proteinAdherence": "Protein adherence",
    "dashboard.missing": "No data",
    "dashboard.empty":
      "There is no data to show yet. Log your weight, your meals and your sessions.",
    "dashboard.steps.notTracked":
      "No step source is connected yet. Your daily goal is {goal} steps.",
    "dashboard.steps.insufficient": "There is no step data for today yet.",
    "dashboard.insights.empty": "No insight yet.",
    "dashboard.brief.workout_consistency_up":
      "You trained {current} times this week, more than the {previous} of last week.",
    "dashboard.brief.workout_consistency_down":
      "You trained {current} times this week, less than the {previous} of last week.",
    "dashboard.brief.protein_below_target":
      "You reached your protein target on {current}% of the tracked days.",
    "dashboard.brief.calorie_drift":
      "You stayed on target on {current}% of the tracked days.",
    "dashboard.brief.weight_towards_goal":
      "You are {current}% of the way to your target weight.",
    "dashboard.brief.recovery_recommended":
      "Your body asks for a rest today. A lighter day will serve you better.",
    "dashboard.brief.nothing_logged":
      "You have not logged anything today. One session or one meal is enough to start.",
    "dashboard.action.start_workout": "Start a session",
    "dashboard.action.log_meal": "Log a meal",
    "dashboard.action.add_protein": "Add {current} g of protein",
    "dashboard.action.ask_coach": "Ask your coach",
    "dashboard.action.review_analysis": "Open the analysis",
    "dashboard.action.open": "Open",
    "dashboard.action.reason.start_workout":
      "You still have {current} sessions left in this week's plan.",
    "dashboard.action.reason.start_workout_unplanned":
      "A short session today keeps your rhythm going.",
    "dashboard.action.reason.log_meal": "Nothing has been eaten today yet.",
    "dashboard.action.reason.add_protein":
      "You are {current} g of protein short of your target.",
    "dashboard.action.reason.ask_coach":
      "Ask your coach about the plan of the week.",
    "dashboard.action.reason.review_analysis": "See the details of your progress.",
    "mobile.dashboard.title": "Dashboard",
  },
} as const;
