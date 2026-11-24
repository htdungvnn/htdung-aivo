/**
 * The copy of the Web shell, the Web sign-in and the Web dashboard.
 *
 * The Web client reads the forest field of the brand, the direction of the
 * Mobile client. The copy lives here, in its own module, so the words of the
 * desktop layout never mix with the words of the mobile layout and neither
 * of them drifts away.
 *
 * The dashboard never shows a raw sentence of the server: the server sends
 * the kind of a statement and the numbers it is based on, and the dictionary
 * turns them into a sentence in the language of the visitor.
 *
 * The copy never claims a certification AIVO does not hold, and never shows
 * a measurement AIVO has no source for. A version number, a compliance
 * standard and a step count are only written down when they are true.
 */
export const webDashboard = {
  vi: {
    "web.shell.tagline": "Health Intel",
    "web.shell.trial.title": "AIVO Pro",
    "web.shell.trial.body":
      "Đang trải nghiệm trọn bộ phân tích sinh trắc học chuyên sâu.",
    "web.shell.quickActions": "Hành động nhanh",
    "web.shell.today": "Hôm nay: {date}",
    "web.shell.signOut": "Đăng xuất",
    "web.shell.userFallback": "Người dùng AIVO",

    "web.login.eyebrow": "AIVO Intelligence Core",
    "web.login.secure": "Sinh trắc học an toàn",
    "web.login.emailHint": "Đăng nhập không cần mật khẩu",
    "web.login.privacy":
      "Dữ liệu bữa ăn và hoạt động của bạn là của riêng bạn: AIVO không dùng nó để bán hay chia sẻ cho bên thứ ba.",
    "web.login.footer":
      "© {year} AIVO. Nền tảng phân tích sinh trắc học và dinh dưỡng cá nhân hoá.",

    "web.dashboard.eyebrow": "AIVO Intelligence Core",
    "web.dashboard.title": "Hệ thống Giám sát Sức khỏe",
    "web.dashboard.subtitle":
      "Theo dõi chỉ số sinh học, dinh dưỡng và vận động của bạn.",
    "web.dashboard.updating": "Cập nhật {time}",
    "web.dashboard.trial": "Đang dùng thử",
    "web.dashboard.trialDays": "Còn {days} ngày",
    "web.dashboard.dailyRoadmap": "Lộ trình hằng ngày",
    "web.dashboard.streak": "Chuỗi {days} ngày",
    "web.dashboard.missionsToday": "Nhiệm vụ hôm nay",
    "web.dashboard.xpProgress": "{earned} / {required} XP",
    "web.dashboard.xpRemaining": "Cần thêm {xp} XP để đạt mục tiêu ngày",
    "web.dashboard.missionXp": "+{xp} XP",
    "web.dashboard.aiHelper": "Trợ lý AI AIVO",
    "web.dashboard.aiRealtime": "Thời gian thực",
    "web.dashboard.aiDiagnosis": "Chẩn đoán buổi sáng",
    "web.dashboard.aiAsk": "Hỏi AI: {question}",
    "web.dashboard.aiAskPlaceholder": "Bữa trưa nhanh giàu đạm gần tôi",
    "web.dashboard.bioTitle": "Chỉ số sinh học thời gian thực",
    "web.dashboard.bioToday": "Hôm nay",
    "web.dashboard.scoreEyebrow": "Chỉ số tổng hợp",
    "web.dashboard.scoreTitle": "Điểm sức khỏe AIVO",
    "web.dashboard.scoreHint":
      "Điểm theo dõi tiến trình thói quen, mức độ vận động và cân bằng dinh dưỡng thích nghi.",
    "web.dashboard.summaryEyebrow": "AIVO Intelligence Core",
    "web.dashboard.summaryTitle": "Tóm tắt & Gợi ý thích ứng",
    "web.dashboard.currentWeek": "Tuần hiện tại",
    "web.dashboard.insightFrequency": "Tần suất tập",
    "web.dashboard.insightProtein": "Chỉ số Protein",
    "web.dashboard.insightCalories": "Mức Calo nạp",
    "web.dashboard.insightFrequencyBody":
      "Bạn tập {current} buổi tuần này, {direction} {previous} buổi so với cùng kỳ tuần trước.",
    "web.dashboard.insightFrequencyUp": "nhiều hơn",
    "web.dashboard.insightFrequencyDown": "ít hơn",
    "web.dashboard.insightProteinBody":
      "Bạn đạt mục tiêu đạm trong {current}% số ngày đã ghi nhận thực đơn.",
    "web.dashboard.insightCaloriesBody":
      "Lượng calo hôm nay còn thiếu {current} kcal để đạt mức thâm hụt lý tưởng.",
    "web.dashboard.historyEyebrow": "Tổng kết chu kỳ",
    "web.dashboard.historyTitle": "Lịch sử theo tuần",
    "web.dashboard.historyRange": "{from} - {to}",
    "web.dashboard.historyGoal": "Mục tiêu tuần",
    "web.dashboard.historyGoalValue": "Đạt {percent}% kỳ vọng",
    "web.dashboard.historyWeight": "Cân nặng",
    "web.dashboard.historyCalories": "Thâm hụt calo",
    "web.dashboard.historySessions": "Số buổi tập",
    "web.dashboard.historyMinutes": "Tổng phút tập",
    "web.dashboard.historyAverageSession": "TB {minutes} phút/buổi",
    "web.dashboard.historyPlanned": "Kế hoạch tuần",
    "web.dashboard.historyPlannedValue": "{count} buổi/tuần",
    "web.dashboard.historyCompletion": "Tiến độ mục tiêu",
    "web.dashboard.historyMacroTitle":
      "Dinh dưỡng & Cân bằng Đa lượng (Macros)",
    "web.dashboard.historyCalorieAccuracy": "Độ chuẩn xác",
    "web.dashboard.historyProteinAccuracy": "Đạt mục tiêu Protein",
    "web.dashboard.historyIntake": "Năng lượng nạp vào so với Mục tiêu cơ bản",
    "web.dashboard.historyReports": "Báo cáo tuần",
    "web.dashboard.historyOpenReports": "Mở báo cáo tuần",
  },
  en: {
    "web.shell.tagline": "Health Intel",
    "web.shell.trial.title": "AIVO Pro",
    "web.shell.trial.body":
      "You are trying the full deep biometric analysis of AIVO.",
    "web.shell.quickActions": "Quick actions",
    "web.shell.today": "Today: {date}",
    "web.shell.signOut": "Sign out",
    "web.shell.userFallback": "AIVO user",

    "web.login.eyebrow": "AIVO Intelligence Core",
    "web.login.secure": "Safe biometrics",
    "web.login.emailHint": "No password needed",
    "web.login.privacy":
      "Your meal and activity data belongs to you: AIVO never uses it to sell or share it with a third party.",
    "web.login.footer":
      "© {year} AIVO. The platform for personalised biometric and nutrition analysis.",

    "web.dashboard.eyebrow": "AIVO Intelligence Core",
    "web.dashboard.title": "Health Monitoring System",
    "web.dashboard.subtitle":
      "Track your biometrics, your nutrition and your training.",
    "web.dashboard.updating": "Updated {time}",
    "web.dashboard.trial": "On trial",
    "web.dashboard.trialDays": "{days} days left",
    "web.dashboard.dailyRoadmap": "Daily roadmap",
    "web.dashboard.streak": "{days} day streak",
    "web.dashboard.missionsToday": "Today's missions",
    "web.dashboard.xpProgress": "{earned} / {required} XP",
    "web.dashboard.xpRemaining": "{xp} XP more to reach the goal of the day",
    "web.dashboard.missionXp": "+{xp} XP",
    "web.dashboard.aiHelper": "AIVO AI Helper",
    "web.dashboard.aiRealtime": "Real time",
    "web.dashboard.aiDiagnosis": "Morning diagnosis",
    "web.dashboard.aiAsk": "Ask AI: {question}",
    "web.dashboard.aiAskPlaceholder": "A quick high-protein lunch near me",
    "web.dashboard.bioTitle": "Real-time biometrics",
    "web.dashboard.bioToday": "Today",
    "web.dashboard.scoreEyebrow": "Composite index",
    "web.dashboard.scoreTitle": "AIVO health score",
    "web.dashboard.scoreHint":
      "A score that follows your habit progress, your activity and the balance of your nutrition.",
    "web.dashboard.summaryEyebrow": "AIVO Intelligence Core",
    "web.dashboard.summaryTitle": "Summary & adaptive suggestions",
    "web.dashboard.currentWeek": "Current week",
    "web.dashboard.insightFrequency": "Training frequency",
    "web.dashboard.insightProtein": "Protein index",
    "web.dashboard.insightCalories": "Calorie intake",
    "web.dashboard.insightFrequencyBody":
      "You trained {current} times this week, {direction} {previous} times compared to the same week last week.",
    "web.dashboard.insightFrequencyUp": "more than",
    "web.dashboard.insightFrequencyDown": "fewer than",
    "web.dashboard.insightProteinBody":
      "You reached your protein target on {current}% of the days you logged a menu for.",
    "web.dashboard.insightCaloriesBody":
      "You are {current} kcal short of the ideal deficit today.",
    "web.dashboard.historyEyebrow": "Period summary",
    "web.dashboard.historyTitle": "Weekly history",
    "web.dashboard.historyRange": "{from} - {to}",
    "web.dashboard.historyGoal": "Goal of the week",
    "web.dashboard.historyGoalValue": "{percent}% of the expectation",
    "web.dashboard.historyWeight": "Weight",
    "web.dashboard.historyCalories": "Calorie deficit",
    "web.dashboard.historySessions": "Sessions",
    "web.dashboard.historyMinutes": "Total minutes",
    "web.dashboard.historyAverageSession": "{minutes} min/session on average",
    "web.dashboard.historyPlanned": "Plan of the week",
    "web.dashboard.historyPlannedValue": "{count} sessions/week",
    "web.dashboard.historyCompletion": "Goal progress",
    "web.dashboard.historyMacroTitle": "Nutrition & macro balance",
    "web.dashboard.historyCalorieAccuracy": "Accuracy",
    "web.dashboard.historyProteinAccuracy": "Protein target reached",
    "web.dashboard.historyIntake": "Intake against your baseline target",
    "web.dashboard.historyReports": "Weekly reports",
    "web.dashboard.historyOpenReports": "Open the weekly reports",
  },
} as const;
