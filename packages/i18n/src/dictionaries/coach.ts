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
    "coach.exercise.SQUAT.name": "Squat",
    "coach.exercise.LUNGE.name": "Lunge",
    "coach.exercise.PUSH_UP.name": "Push-up",
    "coach.exercise.BICEP_CURL.name": "Curl tay",
    "coach.exercise.SHOULDER_PRESS.name": "Nút cỏ vai",
    "coach.exercise.PLANK.name": "Plank",
    "coach.exercise.hint.side": "Đặt camera sang bên hông",
    "coach.exercise.hint.front": "Đặt camera chính diện",
    "coach.exercise.pickerTitle": "Chọn bài tập",
    "coach.exercise.pickerQuestion": "Bạn muốn tập gì?",
    "coach.exercise.pickerEyebrow": "BUỔI TẬP",
    "coach.exercise.pickerAccessibility": "Chọn {name}",
    "coach.guide.cameraTitle": "ĐẶT CAMERA",
    "coach.guide.camera.side":
      "Đặt camera sang bên hông của bạn, cách bạn khoảng 1,5 mét.",
    "coach.guide.camera.front":
      "Đặt camera chính diện trước mặt bạn, cách bạn khoảng 1,5 mét.",
    "coach.guide.camera.step.distance":
      "Lùi lại cho tới khi toàn bộ cơ thể nằm trong khung hình.",
    "coach.guide.camera.step.light":
      "Chọn chỗ sáng đều, không có ánh sáng ngược trực tiếp vào camera.",
    "coach.guide.camera.step.framing":
      "Đưa toàn bộ cơ thể vào khung hình, từ đầu tới giày.",
    "coach.guide.camera.step.steady":
      "Dựng điện thoại ở chỗ chắc chắn, không cầm tay trong lúc tập.",
    "coach.guide.formTitle": "ĐỘNG TÁC",
    "coach.guide.startTitle": "TƯ THẾ BẮT ĐẦU",
    "coach.guide.bottomTitle": "TƯ THẾ THẤP NHẤT",
    "coach.guide.mistakesTitle": "TRÁNH NHỮNG LỖI SAU",
    "coach.guide.SQUAT.start": "Đứng thẳng, chân rộng bằng vai, ngón chân hơi xoay ra.",
    "coach.guide.SQUAT.bottom": "Hạ hông xuống, đầu gối thẳng hướng ngón chân.",
    "coach.guide.LUNGE.start": "Đứng thẳng, hai chân cùng rộng vai.",
    "coach.guide.LUNGE.bottom": "Một chân bước trước, hạ hông xuống đến khi đầu gối sau chạm sàn.",
    "coach.guide.PUSH_UP.start":
      "Nằm sấp, tay rộng hơn vai, thân thân thẳng từ đầu tới gót.",
    "coach.guide.PUSH_UP.bottom":
      "Hạ ngực xuống gần sàn, khuỷu tay chếch 45 độ so với thân.",
    "coach.guide.BICEP_CURL.start":
      "Đứng thẳng, hai tay trước ngực, khuỷu tay sát hông.",
    "coach.guide.BICEP_CURL.bottom":
      "Cuốn tay lên đến khi cẳng tay gần nằm ngang, giữ khuỷu tay đứng yên.",
    "coach.guide.SHOULDER_PRESS.start":
      "Đứng thẳng, hai tay ngang vai, khuỷu tay hơi chếch về trước.",
    "coach.guide.SHOULDER_PRESS.bottom":
      "Đẩy hai tay lên trên đầu, thân thân thẳng và không cong lưng.",
    "coach.guide.PLANK.start":
      "Chống tay dưới vai, thân thân thẳng từ đầu tới gót chân.",
    "coach.guide.PLANK.bottom":
      "Giữ hông ngang với vai và gót chân, thân thân thẳng như một thanh.",
    "coach.guide.squat_excessive_lean": "Ngả người về phía trước quá nhiều.",
    "coach.guide.squat_heel_lift": "Gót chân bị nhấc lên khỏi sàn.",
    "coach.guide.squat_knee_alignment": "Đầu gối lệch vào trong.",
    "coach.guide.squat_incomplete_lockout": "Không đứng thẳng hẳn lên ở cuối.",
    "coach.guide.push_up_sagging_hip": "Hông bị chùng xuống.",
    "coach.guide.bicep_curl_swinging": "Cánh tay đung đưa theo.",
    "coach.guide.lunge_knee_alignment": "Đầu gối lệch vào trong.",
    "coach.guide.shoulder_press_asymmetry": "Hai tay không đều nhau.",
    "coach.guide.plank_hip_sagging": "Hông bị chùng xuống.",
    "coach.guide.open": "Xem hướng dẫn",
    "coach.session.saved":
      "Buổi tập đã được ghi nhận. Trạng thái của bạn đang được cập nhật.",
    "coach.session.savedOffline":
      "Buổi tập đã được ghi nhận trên thiết bị. Phần tóm tắt sẽ có khi bạn có mạng.",
    "coach.session.summaryTitle": "Tổng kết",
        "coach.session.homeTitle": "Huấn luyện viên",
    "coach.session.historyTitle": "Lịch sử buổi tập",
    "coach.session.historyDescription":
      "Xem lại những buổi tập bạn đã hoàn thành và số liệu của từng bài.",
    "coach.session.historyEmpty": "Bạn chưa có buổi tập nào.",
    "coach.session.detailTitle": "Chi tiết buổi tập",
    "coach.session.detailFailed": "Không tải được buổi tập này.",
    "coach.session.notFound": "Không tìm thấy buổi tập này.",
    "coach.session.duration": "Thời lượng",
    "coach.session.reps": "Reps",
    "coach.session.validReps": "Đạt chuẩn",
    "coach.session.exercises": "Bài tập",
    "coach.session.formIssues": "Lỗi kỹ thuật",
    "coach.session.noFormIssues": "Không có lỗi kỹ thuật nào.",
    "coach.session.exertion": "Cảm giác mệt",
    "coach.session.exertionUnknown": "Chưa ghi nhận",
    "coach.session.minutes": "{minutes} phút",
    "coach.session.validRate": "{rate}% đạt chuẩn",
    "coach.session.issueCount": "{count} lần",
    "coach.session.a11y.openDetail": "Xem chi tiết buổi tập",
    "coach.chat.greeting": "Hôm nay bạn cần gì?",
    "coach.chat.placeholder": "Hỏi AIVO...",
    "coach.chat.title": "Trò chuyện với huấn luyện viên",
    "coach.chat.empty": "Bạn chưa có cuộc trò chuyện nào.",
    "coach.chat.emptyHint":
      "Hỏi một câu và huấn luyện viên sẽ trả lời dựa trên dữ liệu của bạn.",
    "coach.chat.send": "Gửi",
    "coach.chat.sending": "Đang gửi...",
    "coach.chat.sendingLabel": "Huấn luyện viên đang trả lời",
    "coach.chat.failed": "Không gửi được câu hỏi. Vui lòng thử lại.",
    "coach.chat.aiUnavailable":
      "Huấn luyện viên AI đang bận. Bạn vẫn có thể xem lại dữ liệu của mình.",
    "coach.chat.history": "LỊCH SỬ TRÒ CHUYỆN",
    "coach.chat.newConversation": "Cuộc trò chuyện mới",
    "coach.chat.messages": "{count} tin nhắn",
    "coach.chat.you": "BẠN",
    "coach.chat.coach": "HUẤN LUYỆN VIÊN",
    "coach.chat.samples.title": "CÓ THỂ HỎI NGAY",
    "coach.chat.sample.planDay": "Lập kế hoạch tập và ăn cho hôm nay",
    "coach.chat.sample.mealBudget":
      "Gợi ý món ăn dưới 30 nghìn, nấu trong 20 phút",
    "coach.chat.sample.mealProtein": "Hôm nay tôi cần ăn bao nhiêu protein?",
    "coach.chat.sample.workoutBeginner": "Tập gì để bắt đầu cho người mới?",
    "coach.chat.sample.weightGoal": "Tôi đang ở đâu so với mục tiêu cân nặng?",
    "coach.chat.sample.recovery": "Cơ tôi mệt, hôm nay nên nghỉ hay tập nhẹ?",
    "coach.chat.sample.exerciseForm": "Squat của tôi sai ở chỗ nào?",
    "coach.session.start": "Bắt đầu buổi tập",
    "coach.session.end": "Kết thúc buổi tập",
    "coach.camera.unavailable":
      "Không thể mở camera. Bạn có thể vẫn tập và ghi nhận thủ công.",
    "coach.camera.permissionNeeded":
      "AIVO cần quyền camera để theo dõi chuyển động của bạn. Bạn có thể vẫn tập và ghi nhận thủ công.",
    "coach.camera.webUnavailable": "Camera không chạy trên trình duyệt",
    "coach.camera.webHint":
      "Theo dõi chuyển động cần một ứng dụng trên điện thoại. Hãy mở AIVO trên iOS hoặc Android để dùng camera.",
    "coach.motion.failed":
      "Không thể chạy mô hình theo dõi chuyển động. Bạn có thể vẫn tập và ghi nhận thủ công.",
    "coach.factor.recent_session_load": "Vừa tập gần đây",
    "coach.factor.recent_training": "Tập liên tiếp",
    "coach.factor.reported_soreness": "Cơ bị căng",
    "coach.factor.reported_energy": "Năng lượng thấp",
    "coach.factor.short_sleep": "Ngủ ít",
    "coach.factor.protein_target_missed": "Thiếu protein",
    "coach.factor.nutrition_off_track": "Dinh dưỡng lệch",
    "coach.factor.calorie_target_missed": "Vượt calo",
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
    "coach.exercise.SQUAT.name": "Squat",
    "coach.exercise.LUNGE.name": "Lunge",
    "coach.exercise.PUSH_UP.name": "Push-up",
    "coach.exercise.BICEP_CURL.name": "Bicep curl",
    "coach.exercise.SHOULDER_PRESS.name": "Shoulder press",
    "coach.exercise.PLANK.name": "Plank",
    "coach.exercise.hint.side": "Place the camera at your side",
    "coach.exercise.hint.front": "Place the camera in front of you",
    "coach.exercise.pickerTitle": "Choose an exercise",
    "coach.exercise.pickerQuestion": "What do you want to train?",
    "coach.exercise.pickerEyebrow": "SESSION",
    "coach.exercise.pickerAccessibility": "Choose {name}",
    "coach.guide.cameraTitle": "SET UP THE CAMERA",
    "coach.guide.camera.side":
      "Put the camera at your side, about 1.5 metres away from you.",
    "coach.guide.camera.front":
      "Put the camera in front of you, about 1.5 metres away from you.",
    "coach.guide.camera.step.distance":
      "Step back until your whole body is inside the frame.",
    "coach.guide.camera.step.light":
      "Pick an evenly lit spot, with no light shining straight into the camera.",
    "coach.guide.camera.step.framing":
      "Bring your whole body into the frame, from your head to your shoes.",
    "coach.guide.camera.step.steady":
      "Stand the phone somewhere solid, and do not hold it while you train.",
    "coach.guide.formTitle": "THE MOVEMENT",
    "coach.guide.startTitle": "START POSITION",
    "coach.guide.bottomTitle": "BOTTOM POSITION",
    "coach.guide.mistakesTitle": "AVOID THESE MISTAKES",
    "coach.guide.SQUAT.start":
      "Stand tall, feet as wide as your shoulders, toes turned slightly out.",
    "coach.guide.SQUAT.bottom":
      "Send your hips down, knees tracking over your toes.",
    "coach.guide.LUNGE.start": "Stand tall, both feet as wide as your shoulders.",
    "coach.guide.LUNGE.bottom":
      "Step one foot forward and lower until your back knee touches the floor.",
    "coach.guide.PUSH_UP.start":
      "Lie face down, hands wider than your shoulders, body straight from head to heels.",
    "coach.guide.PUSH_UP.bottom":
      "Lower your chest close to the floor, elbows at about 45 degrees to your body.",
    "coach.guide.BICEP_CURL.start":
      "Stand tall, both hands in front of your chest, elbows close to your sides.",
    "coach.guide.BICEP_CURL.bottom":
      "Curl your hands up until your forearms are nearly horizontal, and keep your elbows still.",
    "coach.guide.SHOULDER_PRESS.start":
      "Stand tall, both hands at shoulder height, elbows slightly forward.",
    "coach.guide.SHOULDER_PRESS.bottom":
      "Press both hands over your head, body straight and back never arched.",
    "coach.guide.PLANK.start":
      "Set your hands under your shoulders, body straight from head to heels.",
    "coach.guide.PLANK.bottom":
      "Keep your hips level with your shoulders and heels, your body straight like a plank.",
    "coach.guide.squat_excessive_lean": "Leaning forward too much.",
    "coach.guide.squat_heel_lift": "Your heels lift off the floor.",
    "coach.guide.squat_knee_alignment": "Your knees cave inwards.",
    "coach.guide.squat_incomplete_lockout": "Not standing all the way up at the end.",
    "coach.guide.push_up_sagging_hip": "Your hips sag.",
    "coach.guide.bicep_curl_swinging": "Swinging your arms.",
    "coach.guide.lunge_knee_alignment": "Your knees cave inwards.",
    "coach.guide.shoulder_press_asymmetry": "Both arms are not equal.",
    "coach.guide.plank_hip_sagging": "Your hips sag.",
    "coach.guide.open": "See the guide",
    "coach.session.saved":
      "The session was recorded. Your state is being updated.",
    "coach.session.savedOffline":
      "The session was saved on your device. The summary will be there once you are online.",
    "coach.session.summaryTitle": "Summary",
    "coach.session.homeTitle": "Coach",
    "coach.session.historyTitle": "Workout history",
    "coach.session.historyDescription":
      "Look back at the sessions you completed and at the numbers of every exercise.",
    "coach.session.historyEmpty": "You have not trained yet.",
    "coach.session.detailTitle": "Session detail",
    "coach.session.detailFailed": "We couldn't load this session.",
    "coach.session.notFound": "This session was not found.",
    "coach.session.duration": "Duration",
    "coach.session.reps": "Reps",
    "coach.session.validReps": "On target",
    "coach.session.exercises": "Exercises",
    "coach.session.formIssues": "Form issues",
    "coach.session.noFormIssues": "No form issue was detected.",
    "coach.session.exertion": "Perceived effort",
    "coach.session.exertionUnknown": "Not recorded",
    "coach.session.minutes": "{minutes} min",
    "coach.session.validRate": "{rate}% on target",
    "coach.session.issueCount": "{count} times",
    "coach.session.a11y.openDetail": "See the detail of the session",
    "coach.chat.greeting": "What do you need today?",
    "coach.chat.placeholder": "Ask AIVO...",
    "coach.chat.title": "Chat with the coach",
    "coach.chat.empty": "You have no conversation yet.",
    "coach.chat.emptyHint":
      "Ask a question and the coach answers from your own data.",
    "coach.chat.send": "Send",
    "coach.chat.sending": "Sending...",
    "coach.chat.sendingLabel": "The coach is answering",
    "coach.chat.failed": "Your question could not be sent. Please try again.",
    "coach.chat.aiUnavailable":
      "The AI coach is busy. You can still review your own data.",
    "coach.chat.history": "CONVERSATIONS",
    "coach.chat.newConversation": "New conversation",
    "coach.chat.messages": "{count} messages",
    "coach.chat.you": "YOU",
    "coach.chat.coach": "COACH",
    "coach.chat.samples.title": "ASK ME ANYTHING",
    "coach.chat.sample.planDay": "Plan my training and meals for today",
    "coach.chat.sample.mealBudget":
      "Suggest a dish under 30k that takes 20 minutes to cook",
    "coach.chat.sample.mealProtein": "How much protein should I eat today?",
    "coach.chat.sample.workoutBeginner": "What should a beginner train?",
    "coach.chat.sample.weightGoal": "How far am I from my weight goal?",
    "coach.chat.sample.recovery": "My muscles are tired, should I rest or train light?",
    "coach.chat.sample.exerciseForm": "What am I doing wrong in my squat?",
    "coach.session.start": "Start a session",
    "coach.session.end": "End the session",
    "coach.camera.unavailable":
      "The camera could not be opened. You can still train and log it manually.",
    "coach.camera.permissionNeeded":
      "AIVO needs the camera to track your movement. You can still train and log it manually.",
    "coach.camera.webUnavailable": "The camera does not run in a browser",
    "coach.camera.webHint":
      "Movement tracking needs the app on a phone. Open AIVO on iOS or Android to use the camera.",
    "coach.motion.failed":
      "The movement tracking model could not be loaded. You can still train and log it manually.",
    "coach.factor.recent_session_load": "Recently trained",
    "coach.factor.recent_training": "Training streak",
    "coach.factor.reported_soreness": "Tight muscles",
    "coach.factor.reported_energy": "Low energy",
    "coach.factor.short_sleep": "Not enough sleep",
    "coach.factor.protein_target_missed": "Not enough protein",
    "coach.factor.nutrition_off_track": "Nutrition off track",
    "coach.factor.calorie_target_missed": "Over the calories",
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
