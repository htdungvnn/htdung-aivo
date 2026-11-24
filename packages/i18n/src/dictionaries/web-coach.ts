/**
 * The copy of the Coach workspace of the Web app.
 *
 * The Coach is the workspace of the training: the overview of the body state
 * and of the suggestions of the day, the guide of the camera and the log of
 * the sessions. The copy lives in its own module, so the words of the
 * desktop layout never mix with the words of the mobile layout and neither
 * of them drifts away.
 *
 * The workspace never shows a measurement AIVO has no source for. The
 * mockups of the design carried a heart rate, a sleep, a wearable and a
 * pose accuracy; AIVO has no such source, so the workspace shows what the
 * engine really calculates: the readiness, the recovery, the fatigue, the
 * quality of the movement, the confidence of the state and the sessions the
 * device measured.
 */
export const webCoach = {
  vi: {
    "web.coach.eyebrow": "AIVO Intelligence Core",
    "web.coach.title": "Trợ lý AI",
    "web.coach.subtitle":
      "Trạng thái cơ thể, gợi ý hôm nay và lịch sử tập luyện của bạn.",

    "web.coach.tab.overview": "Tổng quan & Gợi ý hôm nay",
    "web.coach.tab.guide": "Hướng dẫn tập & Góc đặt camera",
    "web.coach.tab.history": "Nhật ký & Lịch sử buổi tập",

    "web.coach.overview.stateTitle": "Trạng thái cơ thể",
    "web.coach.overview.readiness": "Điểm sẵn sàng",
    "web.coach.overview.recovery": "Hồi phục tổng hòa",
    "web.coach.overview.fatigue": "Mệt mỏi",
    "web.coach.overview.quality": "Chất lượng vận động",
    "web.coach.overview.confidence": "Độ tin cậy dữ liệu",
    "web.coach.overview.factors": "Yếu tố chính",
    "web.coach.overview.noFactors": "Chưa có yếu tố nào.",
    "web.coach.overview.nutritionTitle": "Dinh dưỡng hôm nay",
    "web.coach.overview.remainingCalories": "Calo còn lại",
    "web.coach.overview.remainingProtein": "Protein còn thiếu",
    "web.coach.overview.missing": "Chưa có dữ liệu",
    "web.coach.overview.suggestionsTitle": "Gợi ý bài tập & Phục hồi hôm nay",
    "web.coach.overview.suggestionsHint":
      "Gợi ý được tính từ trạng thái cơ thể và lịch sử tập của bạn.",
    "web.coach.overview.duration": "{minutes} phút",
    "web.coach.overview.intensity": "Cường độ {level}",
    "web.coach.overview.intensity.1": "Nhẹ",
    "web.coach.overview.intensity.2": "Vừa",
    "web.coach.overview.intensity.3": "Nặng",
    "web.coach.overview.missingIntensity": "Cường độ chưa rõ",

    "web.coach.guide.title": "Hướng dẫn setup góc quay bài tập",
    "web.coach.guide.subtitle":
      "Đặt camera đúng góc để AI đếm reps và sửa form cho chính xác.",
    "web.coach.guide.exerciseTitle": "Chọn bài tập",
    "web.coach.guide.cameraTitle": "Đặt camera",
    "web.coach.guide.cameraFacing.front": "Camera trước",
    "web.coach.guide.cameraFacing.back": "Camera sau",
    "web.coach.guide.preferredView": "Góc quay chuẩn",
    "web.coach.guide.supportedViews": "Các góc quay hỗ trợ",
    "web.coach.guide.view.FRONT": "Chính diện",
    "web.coach.guide.view.FRONT_DIAGONAL": "Chếch 45°",
    "web.coach.guide.view.LEFT_SIDE": "Bên trái",
    "web.coach.guide.view.RIGHT_SIDE": "Bên phải",
    "web.coach.guide.stepsTitle": "Các bước setup",
    "web.coach.guide.formTitle": "Động tác",
    "web.coach.guide.startTitle": "Tư thế bắt đầu",
    "web.coach.guide.bottomTitle": "Tư thế thấp nhất",
    "web.coach.guide.mistakesTitle": "Tránh những lỗi sau",
    "web.coach.guide.targetJoints": "Khớp mục tiêu",
    "web.coach.guide.measurement": "Góc đo chuẩn",
    "web.coach.guide.measurementValue": "Từ {start}° đến {bottom}°",
    "web.coach.guide.holdMeasurement": "Giữ ở {angle}°",
    "web.coach.guide.openSession": "Bắt đầu với camera",
    "web.coach.guide.mobileOnly":
      "Theo dõi chuyển động cần ứng dụng trên điện thoại. Hãy mở AIVO trên iOS hoặc Android để dùng camera.",

    "web.coach.history.title": "Nhật ký & Lịch sử buổi tập",
    "web.coach.history.subtitle":
      "Xem lại những buổi tập bạn đã hoàn thành và số liệu của từng bài.",
    "web.coach.history.totalSessions": "Tổng buổi tập",
    "web.coach.history.totalMinutes": "Tổng thời lượng",
    "web.coach.history.validRate": "Reps đạt chuẩn",
    "web.coach.history.formIssues": "Lỗi tư thế đã sửa",
    "web.coach.history.trendTitle": "Xu hướng chất lượng tập",
    "web.coach.history.trendHint": "Tỉ lệ reps đạt chuẩn của mỗi buổi tập.",
    "web.coach.history.exercisesTitle": "Bài tập đã tập",
    "web.coach.history.exerciseCount": "{count} buổi",
    "web.coach.history.timelineTitle": "Dòng thời gian buổi tập",
    "web.coach.history.empty": "Bạn chưa có buổi tập nào.",
    "web.coach.history.openDetail": "Xem chi tiết buổi tập",
  },
  en: {
    "web.coach.eyebrow": "AIVO Intelligence Core",
    "web.coach.title": "AI Coach",
    "web.coach.subtitle":
      "Your body state, today's suggestions and your training history.",

    "web.coach.tab.overview": "Overview & today's suggestions",
    "web.coach.tab.guide": "Training guide & camera angle",
    "web.coach.tab.history": "Log & session history",

    "web.coach.overview.stateTitle": "Body state",
    "web.coach.overview.readiness": "Readiness score",
    "web.coach.overview.recovery": "Overall recovery",
    "web.coach.overview.fatigue": "Fatigue",
    "web.coach.overview.quality": "Movement quality",
    "web.coach.overview.confidence": "Data confidence",
    "web.coach.overview.factors": "Main factors",
    "web.coach.overview.noFactors": "No factor yet.",
    "web.coach.overview.nutritionTitle": "Nutrition today",
    "web.coach.overview.remainingCalories": "Calories left",
    "web.coach.overview.remainingProtein": "Protein missing",
    "web.coach.overview.missing": "No data yet",
    "web.coach.overview.suggestionsTitle": "Today's exercise & recovery suggestions",
    "web.coach.overview.suggestionsHint":
      "The suggestions are calculated from your body state and your training history.",
    "web.coach.overview.duration": "{minutes} min",
    "web.coach.overview.intensity": "Intensity {level}",
    "web.coach.overview.intensity.1": "Light",
    "web.coach.overview.intensity.2": "Moderate",
    "web.coach.overview.intensity.3": "Heavy",
    "web.coach.overview.missingIntensity": "Intensity unknown",

    "web.coach.guide.title": "How to set the camera up",
    "web.coach.guide.subtitle":
      "Place the camera at the right angle so the AI counts the reps and corrects the form accurately.",
    "web.coach.guide.exerciseTitle": "Choose an exercise",
    "web.coach.guide.cameraTitle": "Set the camera up",
    "web.coach.guide.cameraFacing.front": "Front camera",
    "web.coach.guide.cameraFacing.back": "Back camera",
    "web.coach.guide.preferredView": "Standard angle",
    "web.coach.guide.supportedViews": "Supported angles",
    "web.coach.guide.view.FRONT": "Front",
    "web.coach.guide.view.FRONT_DIAGONAL": "45° diagonal",
    "web.coach.guide.view.LEFT_SIDE": "Left side",
    "web.coach.guide.view.RIGHT_SIDE": "Right side",
    "web.coach.guide.stepsTitle": "The setup steps",
    "web.coach.guide.formTitle": "The movement",
    "web.coach.guide.startTitle": "Start position",
    "web.coach.guide.bottomTitle": "Bottom position",
    "web.coach.guide.mistakesTitle": "Avoid these mistakes",
    "web.coach.guide.targetJoints": "Target joints",
    "web.coach.guide.measurement": "Standard range",
    "web.coach.guide.measurementValue": "From {start}° to {bottom}°",
    "web.coach.guide.holdMeasurement": "Hold at {angle}°",
    "web.coach.guide.openSession": "Start with the camera",
    "web.coach.guide.mobileOnly":
      "Movement tracking needs the app on a phone. Open AIVO on iOS or Android to use the camera.",

    "web.coach.history.title": "Log & session history",
    "web.coach.history.subtitle":
      "Look back at the sessions you completed and at the numbers of every exercise.",
    "web.coach.history.totalSessions": "Total sessions",
    "web.coach.history.totalMinutes": "Total duration",
    "web.coach.history.validRate": "Reps on target",
    "web.coach.history.formIssues": "Form issues corrected",
    "web.coach.history.trendTitle": "Quality of the training over time",
    "web.coach.history.trendHint": "The share of reps on target of every session.",
    "web.coach.history.exercisesTitle": "Exercises you trained",
    "web.coach.history.exerciseCount": "{count} sessions",
    "web.coach.history.timelineTitle": "Workout session timeline",
    "web.coach.history.empty": "You have not trained yet.",
    "web.coach.history.openDetail": "See the detail of the session",
  },
} as const;
