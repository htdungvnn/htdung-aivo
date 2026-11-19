/**
 * The settings copy of AIVO.
 *
 * The settings screen is the only place where the theme and the language are
 * chosen, so its words are deliberately plain.
 */
export const settings = {
  vi: {
    "settings.title": "Cài đặt",
    "settings.appearance": "Giao diện",
    "settings.theme": "Chủ đề",
    "settings.themeDark": "Tối",
    "settings.themeLight": "Sáng",
    "settings.language": "Ngôn ngữ",
    "settings.languageVi": "Tiếng Việt",
    "settings.languageEn": "English",
    "settings.preferencesStoredLocally":
      "Lựa chọn của bạn được lưu trên thiết bị này.",
    "settings.coachVoice": "GIỌNG NÓI TRỢ LÝ AI",
    "settings.coachVoiceEnabled": "Cho phép trợ lý AI nói",
    "settings.coachVoiceAnnounceReps": "Thông báo mỗi lần lặp",
    "settings.coachVoiceRate": "Tốc độ giọng nói",
    "settings.coachVoiceSlow": "Chậm",
    "settings.coachVoiceNormal": "Bình thường",
    "settings.coachVoiceFast": "Nhanh",

    // The profile sections.
    "settings.goals.title": "Mục tiêu của tôi",
    "settings.goals.description":
      "Mục tiêu chính và cân nặng mục tiêu quyết định kế hoạch AIVO lập cho bạn.",
    "settings.goals.primaryGoal": "Mục tiêu chính",
    "settings.goals.targetWeight": "Cân nặng mục tiêu",
    "settings.goals.notSet": "Chưa đặt",
    "settings.goals.noTargetWeight":
      "Bạn chưa đặt cân nặng mục tiêu. AIVO vẫn theo dõi xu hướng cân nặng của bạn.",
    "settings.goals.edit": "Chỉnh sửa mục tiêu",
    "settings.goals.saved": "Đã lưu mục tiêu.",
    "settings.goals.saveFailed": "Không lưu được mục tiêu.",
    "settings.goals.loadFailed": "Không tải được mục tiêu của bạn.",
    "settings.goals.currentWeight": "Cân nặng hiện tại",
    "settings.goals.progress": "Tiến độ",
    "settings.goals.progressUnavailable":
      "Ghi lại cân nặng để xem tiến độ tới mục tiêu.",

    // The body: the inputs of the nutrition target.
    "settings.body.title": "Thông tin cơ thể",
    "settings.body.description":
      "AIVO dùng tuổi, thể trạng, chiều cao và cân nặng để tính lượng calo và protein mỗi ngày của bạn.",
    "settings.body.age": "Tuổi",
    "settings.body.ageUnit": "tuổi",
    "settings.body.physiologicalProfile": "Thể trạng dùng để tính năng lượng",
    "settings.body.physiologicalProfileHint":
      "Chỉ dùng cho công thức năng lượng, không dùng cho mục đích khác.",
    "settings.body.female": "Nữ",
    "settings.body.male": "Nam",
    "settings.body.height": "Chiều cao",
    "settings.body.weight": "Cân nặng dùng để tính",
    "settings.body.save": "Lưu và tính lại",
    "settings.body.saving": "Đang lưu...",
    "settings.body.saved": "Đã lưu. Mục tiêu của bạn đã được tính lại.",
    "settings.body.savedNoPlan":
      "Đã lưu. Mục tiêu sẽ có khi bạn hoàn tất kế hoạch.",
    "settings.body.saveFailed": "Không lưu được thông tin cơ thể.",
    "settings.body.loadFailed": "Không tải được thông tin cơ thể.",
    "settings.body.incomplete": "Hãy điền đủ cả bốn thông tin để AIVO tính mục tiêu.",
    "settings.body.invalid": "Có giá trị nằm ngoài khoảng cho phép.",
    "settings.body.targetTitle": "Mục tiêu mỗi ngày",
    "settings.body.target": "{calories} kcal · {protein} g protein",
    "settings.body.noTarget":
      "Chưa có mục tiêu dinh dưỡng. Điền đủ thông tin để AIVO tính cho bạn.",
    "settings.body.notMedical":
      "Đây là ước tính để lập kế hoạch, không phải chẩn đoán y tế.",

    // The preferences.
    "settings.preferences.title": "Tùy chọn",
    "settings.preferences.description":
      "Cách AIVO tính toán và trình bày số liệu của bạn.",
    "settings.preferences.units": "Hệ đơn vị",
    "settings.preferences.unitsDescription":
      "Dùng cho cân nặng, chiều cao và khoảng cách.",
    "settings.preferences.unitsMetric": "Hệ mét",
    "settings.preferences.unitsImperial": "Hệ Anh",
    "settings.preferences.saved": "Đã lưu tùy chọn.",
    "settings.preferences.saveFailed": "Không lưu được tùy chọn.",
    "settings.preferences.loadFailed": "Không tải được tùy chọn của bạn.",
    "settings.preferences.reportPreferences": "Báo cáo tuần",
    "settings.preferences.reportPreferencesDescription":
      "Chọn ngày và giờ bạn nhận báo cáo tuần.",
    "settings.preferences.openReportPreferences": "Mở tùy chọn báo cáo",

    // The notifications.
    "settings.notifications.title": "Thông báo",
    "settings.notifications.description":
      "Chọn loại thông báo bạn muốn nhận từ AIVO.",
    "settings.notifications.missions": "Nhiệm vụ hằng ngày",
    "settings.notifications.missionsDescription":
      "Nhắc bạn về các nhiệm vụ còn lại trong ngày.",
    "settings.notifications.workout": "Tập luyện",
    "settings.notifications.workoutDescription":
      "Nhắc bạn về buổi tập đã lên lịch.",
    "settings.notifications.nutrition": "Dinh dưỡng",
    "settings.notifications.nutritionDescription":
      "Nhắc bạn ghi lại bữa ăn.",
    "settings.notifications.streak": "Chuỗi ngày",
    "settings.notifications.streakDescription":
      "Nhắc bạn giữ chuỗi ngày liên tục.",
    "settings.notifications.weeklyReport": "Báo cáo tuần",
    "settings.notifications.weeklyReportDescription":
      "Bản tóm tắt tuần của bạn, gửi qua email.",
    "settings.notifications.unavailable": "Chưa có",
    "settings.notifications.unavailableDescription":
      "AIVO chưa gửi thông báo đẩy. Khi có, bạn sẽ bật được ở đây.",
    "settings.notifications.loadFailed": "Không tải được cài đặt thông báo.",
    "settings.notifications.saveFailed": "Không lưu được cài đặt thông báo.",
    "settings.notifications.openReportPreferences": "Mở tùy chọn báo cáo",

    // The privacy.
    "settings.privacy.title": "Quyền riêng tư và dữ liệu",
    "settings.privacy.description":
      "Dữ liệu sức khoẻ của bạn là thông tin nhạy cảm. AIVO chỉ lưu những gì cần thiết và cho bạn xem toàn bộ dữ liệu đó.",
    "settings.privacy.data": "Dữ liệu AIVO lưu",
    "settings.privacy.body": "Cơ thể",
    "settings.privacy.bodyDescription":
      "Cân nặng, mỡ cơ thể và vòng eo bạn đã ghi.",
    "settings.privacy.nutrition": "Dinh dưỡng",
    "settings.privacy.nutritionDescription":
      "Các bữa ăn bạn đã ghi và dinh dưỡng của chúng.",
    "settings.privacy.workouts": "Buổi tập",
    "settings.privacy.workoutsDescription":
      "Các buổi tập bạn đã ghi, gồm số lần lặp và bài tập.",
    "settings.privacy.coach": "Trò chuyện với trợ lý AI",
    "settings.privacy.coachDescription":
      "Các câu hỏi của bạn và câu trả lời của trợ lý AI.",
    "settings.privacy.reports": "Báo cáo",
    "settings.privacy.reportsDescription":
      "Các báo cáo tuần AIVO tạo cho bạn.",
    "settings.privacy.aiNote":
      "Khi bạn hỏi trợ lý AI, dữ liệu tập luyện và dinh dưỡng liên quan được gửi tới nhà cung cấp AI của AIVO để tạo câu trả lời.",
    "settings.privacy.legal": "Điều khoản và chính sách",
    "settings.privacy.legalDescription":
      "AIVO chỉ dùng dữ liệu của bạn để lên kế hoạch và đồng hành cùng bạn.",

    // The integrations.
    "settings.integrations.title": "Tích hợp",
    "settings.integrations.description":
      "Các cách bạn đăng nhập vào AIVO.",
    "settings.integrations.signInMethods": "Phương thức đăng nhập",
    "settings.integrations.providerGoogle": "Google",
    "settings.integrations.providerFacebook": "Facebook",
    "settings.integrations.providerEmail": "Mã qua email",
    "settings.integrations.verified": "Đã xác thực",
    "settings.integrations.notVerified": "Chưa xác thực",
    "settings.integrations.linkedOn": "Liên kết ngày {date}",
    "settings.integrations.loadFailed": "Không tải được các phương thức đăng nhập.",
    "settings.integrations.empty": "Chưa có phương thức đăng nhập nào.",

    // The email.
    "settings.email.title": "Email",
    "settings.email.description": "Email dùng cho tài khoản của bạn.",
    "settings.email.currentEmail": "Email hiện tại",
    "settings.email.noEmail": "Tài khoản của bạn chưa có email.",
    "settings.email.notSet": "Chưa thiết lập",
    "settings.email.weeklyReport": "Báo cáo tuần",
    "settings.email.weeklyReportDescription":
      "Chọn có nhận bản tóm tắt tuần qua email không.",
    "settings.email.enabled": "Nhận báo cáo tuần qua email",
    "settings.email.loadFailed": "Không tải được cài đặt email của bạn.",
    "settings.email.saveFailed": "Không lưu được cài đặt email.",
    "settings.email.saved": "Đã lưu cài đặt email.",
  },
  en: {
    "settings.title": "Settings",
    "settings.appearance": "Appearance",
    "settings.theme": "Theme",
    "settings.themeDark": "Dark",
    "settings.themeLight": "Light",
    "settings.language": "Language",
    "settings.languageVi": "Tiếng Việt",
    "settings.languageEn": "English",
    "settings.preferencesStoredLocally":
      "Your choices are stored on this device.",
    "settings.coachVoice": "COACH VOICE",
    "settings.coachVoiceEnabled": "Let the coach speak",
    "settings.coachVoiceAnnounceReps": "Announce every repetition",
    "settings.coachVoiceRate": "Speed of the voice",
    "settings.coachVoiceSlow": "Slow",
    "settings.coachVoiceNormal": "Normal",
    "settings.coachVoiceFast": "Fast",

    // The profile sections.
    "settings.goals.title": "My goals",
    "settings.goals.description":
      "Your main goal and your target weight shape the plan AIVO builds for you.",
    "settings.goals.primaryGoal": "Main goal",
    "settings.goals.targetWeight": "Target weight",
    "settings.goals.notSet": "Not set",
    "settings.goals.noTargetWeight":
      "You have not set a target weight. AIVO still follows the trend of your weight.",
    "settings.goals.edit": "Edit your goal",
    "settings.goals.saved": "Your goal is saved.",
    "settings.goals.saveFailed": "We couldn't save your goal.",
    "settings.goals.loadFailed": "We couldn't load your goal.",
    "settings.goals.currentWeight": "Current weight",
    "settings.goals.progress": "Progress",
    "settings.goals.progressUnavailable":
      "Record your weight to see the progress towards your goal.",

    // The body: the inputs of the nutrition target.
    "settings.body.title": "Body details",
    "settings.body.description":
      "AIVO uses your age, physiological profile, height and weight to calculate your daily calories and protein.",
    "settings.body.age": "Age",
    "settings.body.ageUnit": "years",
    "settings.body.physiologicalProfile": "Profile used for the energy calculation",
    "settings.body.physiologicalProfileHint":
      "Only used by the energy formula, never for anything else.",
    "settings.body.female": "Female",
    "settings.body.male": "Male",
    "settings.body.height": "Height",
    "settings.body.weight": "Weight used for the calculation",
    "settings.body.save": "Save and recalculate",
    "settings.body.saving": "Saving...",
    "settings.body.saved": "Saved. Your target was recalculated.",
    "settings.body.savedNoPlan":
      "Saved. Your target will appear once you finish your plan.",
    "settings.body.saveFailed": "We couldn't save your body details.",
    "settings.body.loadFailed": "We couldn't load your body details.",
    "settings.body.incomplete": "Fill in all four details so AIVO can calculate your target.",
    "settings.body.invalid": "A value is outside the allowed range.",
    "settings.body.targetTitle": "Daily target",
    "settings.body.target": "{calories} kcal · {protein} g protein",
    "settings.body.noTarget":
      "No nutrition target yet. Fill in your details so AIVO can calculate it.",
    "settings.body.notMedical":
      "This is an estimate for planning, not a medical assessment.",

    // The preferences.
    "settings.preferences.title": "Preferences",
    "settings.preferences.description":
      "How AIVO calculates and presents your numbers.",
    "settings.preferences.units": "Units",
    "settings.preferences.unitsDescription":
      "Used for your weight, your height and your distances.",
    "settings.preferences.unitsMetric": "Metric",
    "settings.preferences.unitsImperial": "Imperial",
    "settings.preferences.saved": "Your preferences are saved.",
    "settings.preferences.saveFailed": "We couldn't save your preferences.",
    "settings.preferences.loadFailed": "We couldn't load your preferences.",
    "settings.preferences.reportPreferences": "Weekly report",
    "settings.preferences.reportPreferencesDescription":
      "Choose the day and the time your weekly report reaches you.",
    "settings.preferences.openReportPreferences": "Open the report preferences",

    // The notifications.
    "settings.notifications.title": "Notifications",
    "settings.notifications.description":
      "Choose the notifications you want to receive from AIVO.",
    "settings.notifications.missions": "Daily missions",
    "settings.notifications.missionsDescription":
      "Remind you about the missions you still have left.",
    "settings.notifications.workout": "Workouts",
    "settings.notifications.workoutDescription":
      "Remind you about your scheduled training session.",
    "settings.notifications.nutrition": "Nutrition",
    "settings.notifications.nutritionDescription":
      "Remind you to log your meals.",
    "settings.notifications.streak": "Streak",
    "settings.notifications.streakDescription":
      "Remind you to keep your streak going.",
    "settings.notifications.weeklyReport": "Weekly report",
    "settings.notifications.weeklyReportDescription":
      "Your weekly summary, delivered by email.",
    "settings.notifications.unavailable": "Not available yet",
    "settings.notifications.unavailableDescription":
      "AIVO does not send push notifications yet. You will be able to switch them on here.",
    "settings.notifications.loadFailed":
      "We couldn't load your notification settings.",
    "settings.notifications.saveFailed":
      "We couldn't save your notification settings.",
    "settings.notifications.openReportPreferences": "Open the report preferences",

    // The privacy.
    "settings.privacy.title": "Privacy and data",
    "settings.privacy.description":
      "Your health data is sensitive. AIVO stores only what it needs and lets you see everything.",
    "settings.privacy.data": "The data AIVO stores",
    "settings.privacy.body": "Body",
    "settings.privacy.bodyDescription":
      "The weight, the body fat and the waist measurements you recorded.",
    "settings.privacy.nutrition": "Nutrition",
    "settings.privacy.nutritionDescription":
      "The meals you logged and their nutrition.",
    "settings.privacy.workouts": "Workouts",
    "settings.privacy.workoutsDescription":
      "The workouts you recorded, with your repetitions and your exercises.",
    "settings.privacy.coach": "Coach conversations",
    "settings.privacy.coachDescription":
      "Your questions and the answers of your AI coach.",
    "settings.privacy.reports": "Reports",
    "settings.privacy.reportsDescription":
      "The weekly reports generated for you.",
    "settings.privacy.aiNote":
      "When you ask the coach, the related workout and nutrition data is sent to the AI provider of AIVO so it can answer you.",
    "settings.privacy.legal": "Terms and privacy",
    "settings.privacy.legalDescription":
      "AIVO only uses your data to build your plan and to stay by your side.",

    // The integrations.
    "settings.integrations.title": "Integrations",
    "settings.integrations.description": "The ways you sign in to AIVO.",
    "settings.integrations.signInMethods": "Sign-in methods",
    "settings.integrations.providerGoogle": "Google",
    "settings.integrations.providerFacebook": "Facebook",
    "settings.integrations.providerEmail": "Email code",
    "settings.integrations.verified": "Verified",
    "settings.integrations.notVerified": "Not verified",
    "settings.integrations.linkedOn": "Linked on {date}",
    "settings.integrations.loadFailed":
      "We couldn't load your sign-in methods.",
    "settings.integrations.empty": "No sign-in method is linked yet.",

    // The email.
    "settings.email.title": "Email",
    "settings.email.description": "The email of your account.",
    "settings.email.currentEmail": "Current email",
    "settings.email.noEmail": "Your account has no email yet.",
    "settings.email.notSet": "Not set",
    "settings.email.weeklyReport": "Weekly report",
    "settings.email.weeklyReportDescription":
      "Choose whether you receive the weekly summary by email.",
    "settings.email.enabled": "Receive the weekly report by email",
    "settings.email.loadFailed": "We couldn't load your email settings.",
    "settings.email.saveFailed": "We couldn't save your email settings.",
    "settings.email.saved": "Your email settings are saved.",
  },
} as const;
