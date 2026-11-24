/**
 * The copy of the information of the user.
 *
 * The page of the information of the user shows everything about the body
 * and the health of the user. The words live here so the two clients read
 * the same labels for the same rows.
 */
export const userInfo = {
  vi: {
    "userInfo.title": "Thông tin của bạn",
    "userInfo.description":
      "Mọi thông tin AIVO dùng để tính mục tiêu cho bạn. Chạm vào một dòng để sửa.",
    "userInfo.body": "Thông tin cơ thể",
    "userInfo.goal": "Mục tiêu",
    "userInfo.target": "Mục tiêu mỗi ngày",
    "userInfo.edit": "Sửa",
    "userInfo.notSet": "Chưa đặt",
    "userInfo.loadFailed": "Không tải được thông tin của bạn.",
    "userInfo.targetUnavailable":
      "Chưa có mục tiêu dinh dưỡng. Điền đủ thông tin cơ thể để AIVO tính cho bạn.",
    "userInfo.notMedical":
      "Đây là ước tính để lập kế hoạch, không phải chẩn đoán y tế.",
    "userInfo.sensitive":
      "Thông tin này là dữ liệu sức khỏe của bạn. AIVO chỉ dùng để lập kế hoạch và không chia sẻ cho bên thứ ba.",
  },
  en: {
    "userInfo.title": "Your information",
    "userInfo.description":
      "Everything AIVO uses to calculate your target. Tap a row to edit it.",
    "userInfo.body": "Body details",
    "userInfo.goal": "Goal",
    "userInfo.target": "Daily target",
    "userInfo.edit": "Edit",
    "userInfo.notSet": "Not set",
    "userInfo.loadFailed": "We couldn't load your information.",
    "userInfo.targetUnavailable":
      "There is no nutrition target yet. Fill in your body details so AIVO can calculate one.",
    "userInfo.notMedical":
      "This is an estimate for planning, not a medical diagnosis.",
    "userInfo.sensitive":
      "This is your health data. AIVO uses it to build your plan and never shares it with a third party.",
  },
} as const;
