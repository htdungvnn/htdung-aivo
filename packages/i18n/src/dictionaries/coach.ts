/**
 * The coach screen copy of AIVO.
 *
 * The words of the coach are spoken by the app and shown on the screen, so
 * they stay short in both languages. The names of the exercises are the
 * English ones in both languages, because that is what the users recognise.
 */
export const coach = {
  vi: {
    "coach.title": "Huấn luyện viên AI",
    "coach.loading": "Đang tải dữ liệu huấn luyện...",
    "coach.loadFailed": "Không tải được dữ liệu huấn luyện",
    "coach.bodyState": "TRẠNG THÁI CƠ THỂ",
    "coach.noBodyState":
      "Hoàn thành một buổi tập để xem trạng thái cơ thể của bạn.",
    "coach.recovery": "Hồi phục",
    "coach.fatigue": "Mệt mỏi",
    "coach.quality": "Chất lượng",
    "coach.confidence": "Độ tin cậy",
    "coach.recommendations": "GỢI Ý",
    "coach.noRecommendations":
      "Chưa có gợi ý nào. Bạn vẫn có thể tập bất cứ lúc nào.",
    "coach.sessions": "BUỔI TẬP GẦN ĐÂY",
    "coach.noSessions": "Bạn chưa có buổi tập nào.",
    "coach.sessionSummary": "{reps} reps · {valid} đạt chuẩn",
    "coach.aiUnavailable":
      "Trợ lý AI đang bận. Các gợi ý dưới đây vẫn được tính từ dữ liệu của bạn.",
    "coach.readiness.READY": "Sẵn sàng",
    "coach.readiness.MOSTLY_READY": "Khá ổn",
    "coach.readiness.MODERATE_RECOVERY_NEEDED": "Cần hồi phục",
    "coach.readiness.RECOVERY_RECOMMENDED": "Nên nghỉ",
    "coach.readiness.INSUFFICIENT_DATA": "Chưa đủ dữ liệu",
    "coach.type.EXERCISE": "Bài tập",
    "coach.type.RECOVERY": "Hồi phục",
    "coach.type.MEAL": "Bữa ăn",
    "coach.type.PROTEIN": "Protein",
    "coach.type.CALORIE": "Calo",
    "coach.type.INTENSITY": "Cường độ",
    "coach.type.MOBILITY": "Khả năng vận động",
    "coach.type.REST": "Nghỉ ngơi",
    "mobile.coach.open": "Huấn luyện viên AI",
    "mobile.coach.startSession": "Bắt đầu buổi tập",
    "mobile.coach.chooseExercise": "Chọn bài tập",
    "mobile.coach.reps": "REPS",
    "mobile.coach.start": "Bắt đầu",
    "mobile.coach.stop": "Kết thúc",
    "mobile.coach.frameHint": "Hãy đưa toàn bộ cơ thể vào khung hình",
    "mobile.coach.cameraNeeded":
      "AIVO cần quyền camera để theo dõi chuyển động của bạn. Bạn có thể vẫn tập và ghi nhận thủ công.",
    "mobile.coach.modelFailed":
      "Không thể tải mô hình theo dõi chuyển động. Bạn có thể vẫn tập và ghi nhận thủ công.",
    "mobile.coach.summaryTitle": "Hoàn thành rồi!",
    "mobile.coach.summaryPending":
      "Buổi tập đã được ghi nhận trên thiết bị. Phần tóm tắt sẽ có khi bạn có mạng.",
    "mobile.coach.backToCoach": "Về trang huấn luyện viên",
    "mobile.coach.record": "Ghi video",
    "mobile.coach.stopRecording": "Dừng ghi",
    "mobile.coach.recording": "Đang ghi",
    "mobile.coach.recordDisclosure":
      "Video được ghi trên máy và không được tải lên. Bạn xoá được bất cứ lúc nào.",
    "mobile.coach.recordFailed": "Không ghi được video trên máy này.",
    "mobile.coach.recordingReady": "Video đã lưu trên máy",
    "mobile.coach.watchRecording": "Xem video",
    "mobile.coach.deleteRecording": "Xoá video",
    "mobile.coach.noRecording": "Bạn chưa ghi video buổi tập này.",
    "mobile.coach.switchCamera": "Đổi camera",
    "mobile.coach.frontCamera": "Camera chính diện",
    "mobile.coach.backCamera": "Camera sau",
    "mobile.coach.cameraFrontHint": "Đặt camera chính diện",
    "mobile.coach.cameraSideHint": "Đặt camera sang bên hông",
    "mobile.coach.cameraSideViewExpected":
      "Bài này được đo từ góc bên hông. Camera chính diện có thể đo chưa chính xác.",
    "mobile.coach.cameraFrontViewExpected":
      "Bài này được đo từ góc chính diện. Camera sau có thể đo chưa chính xác.",
  },
  en: {
    "coach.title": "AI Coach",
    "coach.loading": "Loading your training data...",
    "coach.loadFailed": "Could not load your training data",
    "coach.bodyState": "BODY STATE",
    "coach.noBodyState":
      "Complete a session to see the state of your body.",
    "coach.recovery": "Recovery",
    "coach.fatigue": "Fatigue",
    "coach.quality": "Quality",
    "coach.confidence": "Confidence",
    "coach.recommendations": "RECOMMENDATIONS",
    "coach.noRecommendations":
      "No recommendation yet. You can still train any time.",
    "coach.sessions": "RECENT SESSIONS",
    "coach.noSessions": "You have not trained yet.",
    "coach.sessionSummary": "{reps} reps · {valid} on target",
    "coach.aiUnavailable":
      "The AI assistant is busy. The recommendations below are still calculated from your own data.",
    "coach.readiness.READY": "Ready",
    "coach.readiness.MOSTLY_READY": "Mostly ready",
    "coach.readiness.MODERATE_RECOVERY_NEEDED": "Recovery needed",
    "coach.readiness.RECOVERY_RECOMMENDED": "Rest advised",
    "coach.readiness.INSUFFICIENT_DATA": "Not enough data",
    "coach.type.EXERCISE": "Exercise",
    "coach.type.RECOVERY": "Recovery",
    "coach.type.MEAL": "Meal",
    "coach.type.PROTEIN": "Protein",
    "coach.type.CALORIE": "Calories",
    "coach.type.INTENSITY": "Intensity",
    "coach.type.MOBILITY": "Mobility",
    "coach.type.REST": "Rest",
    "mobile.coach.open": "AI Coach",
    "mobile.coach.startSession": "Start a session",
    "mobile.coach.chooseExercise": "Choose an exercise",
    "mobile.coach.reps": "REPS",
    "mobile.coach.start": "Start",
    "mobile.coach.stop": "Stop",
    "mobile.coach.frameHint": "Bring your whole body into the frame",
    "mobile.coach.cameraNeeded":
      "AIVO needs the camera to track your movement. You can still train and log it manually.",
    "mobile.coach.modelFailed":
      "The movement tracking model could not be loaded. You can still train and log it manually.",
    "mobile.coach.summaryTitle": "All done!",
    "mobile.coach.summaryPending":
      "The session was saved on your device. The summary will be there once you are online.",
    "mobile.coach.backToCoach": "Back to the coach",
    "mobile.coach.record": "Record video",
    "mobile.coach.stopRecording": "Stop recording",
    "mobile.coach.recording": "Recording",
    "mobile.coach.recordDisclosure":
      "The video is recorded on your device and is never uploaded. You can delete it at any time.",
    "mobile.coach.recordFailed": "This device could not record the video.",
    "mobile.coach.recordingReady": "The video is saved on your device",
    "mobile.coach.watchRecording": "Watch the video",
    "mobile.coach.deleteRecording": "Delete the video",
    "mobile.coach.noRecording": "You did not record this session.",
    "mobile.coach.switchCamera": "Switch camera",
    "mobile.coach.frontCamera": "Front camera",
    "mobile.coach.backCamera": "Back camera",
    "mobile.coach.cameraFrontHint": "Place the camera in front of you",
    "mobile.coach.cameraSideHint": "Place the camera at your side",
    "mobile.coach.cameraSideViewExpected":
      "This exercise is measured from the side. The front camera may measure it less accurately.",
    "mobile.coach.cameraFrontViewExpected":
      "This exercise is measured from the front. The back camera may measure it less accurately.",
  },
} as const;
