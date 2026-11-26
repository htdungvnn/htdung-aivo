/**
 * The error copy of AIVO.
 *
 * The API answers with a stable error code, never with a sentence. This
 * dictionary is the only place where a code becomes a sentence, in the
 * language of the visitor.
 *
 * A code that is not in this dictionary falls back to `errors.generic`, so a
 * code from a newer server never reaches the interface as a raw string.
 */
export const errors = {
  vi: {
    "errors.generic": "Đã xảy ra lỗi. Vui lòng thử lại.",
    "errors.INVALID_REQUEST": "Yêu cầu không hợp lệ. Vui lòng thử lại.",
    "errors.RATE_LIMITED":
      "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.",
    "errors.OTP_INVALID": "Mã xác thực không đúng.",
    "errors.OTP_EXPIRED": "Mã xác thực đã hết hạn. Hãy yêu cầu mã mới.",
    "errors.OTP_ATTEMPTS_EXCEEDED":
      "Bạn đã nhập sai quá nhiều lần. Hãy yêu cầu mã mới.",
    "errors.OAUTH_FAILED": "Đăng nhập không thành công. Vui lòng thử lại.",
    "errors.OAUTH_STATE_INVALID":
      "Phiên đăng nhập không hợp lệ. Vui lòng thử lại.",
    "errors.SESSION_INVALID": "Bạn chưa đăng nhập.",
    "errors.SESSION_EXPIRED":
      "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
    "errors.AUTH_INTERNAL_ERROR": "Đã xảy ra lỗi. Vui lòng thử lại.",
    "errors.ANALYSIS_NO_DATA": "Chưa có đủ dữ liệu để phân tích.",
    "errors.ANALYSIS_INTERNAL_ERROR": "Đã xảy ra lỗi. Vui lòng thử lại.",
    "errors.MISSION_NOT_FOUND": "Không tìm thấy nhiệm vụ này.",
    "errors.MISSION_ALREADY_COMPLETED":
      "Bạn đã hoàn thành nhiệm vụ này rồi.",
    "errors.MISSIONS_INTERNAL_ERROR": "Đã xảy ra lỗi. Vui lòng thử lại.",
    "errors.BILLING_SUBSCRIPTION_NOT_FOUND":
      "Không tìm thấy gói đăng ký của bạn.",
    "errors.BILLING_PLAN_NOT_FOUND": "Không tìm thấy gói này.",
    "errors.BILLING_FEATURE_LOCKED":
      "Gói của bạn chưa bao gồm tính năng này.",
    "errors.BILLING_QUOTA_EXCEEDED":
      "Bạn đã dùng hết hạn mức của kỳ này.",
    "errors.BILLING_PROVIDER_UNAVAILABLE":
      "Cổng thanh toán tạm thời không hoạt động. Vui lòng thử lại sau.",
    "errors.BILLING_TRIAL_ALREADY_USED": "Bạn đã dùng gói dùng thử.",
    "errors.BILLING_NOTHING_TO_CANCEL":
      "Bạn không có gói đăng ký nào để huỷ.",
    "errors.BILLING_REFERRAL_CODE_INVALID": "Mã mời không đúng.",
    "errors.BILLING_REFERRAL_SELF": "Bạn không thể dùng mã mời của chính mình.",
    "errors.BILLING_REFERRAL_ALREADY_REDEEMED": "Bạn đã dùng một mã mời rồi.",
    "errors.BILLING_REFERRAL_NOT_ELIGIBLE":
      "Tài khoản này không thể dùng mã mời. Mã mời chỉ dùng được trong 14 ngày đầu của bản dùng thử.",
    "errors.BILLING_INTERNAL_ERROR": "Đã xảy ra lỗi. Vui lòng thử lại.",
    "errors.DASHBOARD_NO_DATA": "Chưa có dữ liệu cho bảng điều khiển.",
    "errors.DASHBOARD_INTERNAL_ERROR": "Đã xảy ra lỗi. Vui lòng thử lại.",
    "errors.NUTRITION_SCAN_FAILED":
      "Không thể nhận diện món ăn. Hãy thử lại với ảnh khác.",
    "errors.NUTRITION_IMAGE_TOO_LARGE":
      "Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn.",
    "errors.NUTRITION_IMAGE_UNSUPPORTED":
      "Định dạng ảnh không được hỗ trợ.",
    "errors.NUTRITION_SCAN_NOT_FOUND": "Không tìm thấy lần quét này.",
    "errors.NUTRITION_MEAL_NOT_FOUND": "Không tìm thấy bữa ăn này.",
    "errors.NUTRITION_PLAN_NOT_FOUND": "Không tìm thấy thực đơn của bạn.",
    "errors.NUTRITION_PLAN_INFEASIBLE":
      "Không tạo được thực đơn với các lựa chọn này. Hãy thử đổi lựa chọn.",
    "errors.NUTRITION_NO_TARGET": "Chưa có mục tiêu dinh dưỡng.",
    "errors.NUTRITION_INTERNAL_ERROR": "Đã xảy ra lỗi. Vui lòng thử lại.",
    "errors.COACH_SESSION_NOT_FOUND": "Không tìm thấy buổi tập này.",
    "errors.COACH_EXERCISE_NOT_FOUND": "Không tìm thấy bài tập này.",
    "errors.COACH_METRICS_OUT_OF_RANGE": "Chỉ số không hợp lệ.",
    "errors.COACH_NO_PLAN": "Chưa có kế hoạch tập luyện.",
    "errors.COACH_AI_UNAVAILABLE":
      "Trợ lý AI đang bận. Vui lòng thử lại sau.",
    "errors.COACH_CONVERSATION_NOT_FOUND":
      "Không tìm thấy cuộc trò chuyện này.",
    "errors.COACH_MESSAGE_TOO_LONG":
      "Câu hỏi của bạn quá dài. Vui lòng rút gọn lại.",
    "errors.COACH_RATE_LIMITED":
      "Bạn hỏi hơi nhiều. Vui lòng đợi một chút.",
    "errors.COACH_INTERNAL_ERROR": "Đã xảy ra lỗi. Vui lòng thử lại.",
    "errors.API_TIMEOUT":
      "Yêu cầu mất quá nhiều thời gian. Vui lòng thử lại.",
    "errors.ONBOARDING_INCOMPLETE": "Bạn chưa hoàn tất thiết lập.",
    "errors.ONBOARDING_ALREADY_COMPLETED": "Bạn đã hoàn tất thiết lập rồi.",
    "errors.PLAN_GENERATION_FAILED":
      "Không thể tạo kế hoạch. Vui lòng thử lại.",
    "errors.ONBOARDING_INTERNAL_ERROR": "Đã xảy ra lỗi. Vui lòng thử lại.",
    "errors.SCHEDULE_ITEM_NOT_FOUND": "Không tìm thấy mục lịch này.",
    "errors.SCHEDULE_CONFLICT":
      "Mục lịch này bị trùng với một mục khác.",
    "errors.SCHEDULE_LOCKED": "Mục lịch này đang bị khoá.",
    "errors.SCHEDULE_ITEM_ALREADY_COMPLETED":
      "Bạn đã hoàn thành mục lịch này rồi.",
    "errors.SCHEDULE_NO_ALTERNATIVE":
      "Chưa có bài nào khác phù hợp để thay bài này.",
    "errors.SCHEDULE_INTERNAL_ERROR": "Đã xảy ra lỗi. Vui lòng thử lại.",
    "errors.REPORT_NOT_FOUND": "Không tìm thấy báo cáo này.",
    "errors.REPORT_INTERNAL_ERROR": "Đã xảy ra lỗi. Vui lòng thử lại.",
  },
  en: {
    "errors.generic": "Something went wrong. Please try again.",
    "errors.INVALID_REQUEST": "That request was not valid.",
    "errors.RATE_LIMITED":
      "You have tried too many times. Please try again later.",
    "errors.OTP_INVALID": "That verification code is not correct.",
    "errors.OTP_EXPIRED":
      "That verification code has expired. Please request a new one.",
    "errors.OTP_ATTEMPTS_EXCEEDED":
      "You have entered the code too many times. Please request a new one.",
    "errors.OAUTH_FAILED": "Signing in with that provider failed.",
    "errors.OAUTH_STATE_INVALID":
      "That sign-in session is not valid. Please try again.",
    "errors.SESSION_INVALID": "You are not signed in.",
    "errors.SESSION_EXPIRED": "Your session has expired. Please sign in again.",
    "errors.AUTH_INTERNAL_ERROR": "Something went wrong. Please try again.",
    "errors.ANALYSIS_NO_DATA": "There is not enough data to analyse yet.",
    "errors.ANALYSIS_INTERNAL_ERROR": "Something went wrong. Please try again.",
    "errors.MISSION_NOT_FOUND": "That mission could not be found.",
    "errors.MISSION_ALREADY_COMPLETED":
      "You have already completed that mission.",
    "errors.MISSIONS_INTERNAL_ERROR": "Something went wrong. Please try again.",
    "errors.BILLING_SUBSCRIPTION_NOT_FOUND":
      "Your subscription could not be found.",
    "errors.BILLING_PLAN_NOT_FOUND": "That plan could not be found.",
    "errors.BILLING_FEATURE_LOCKED":
      "Your plan does not include that feature.",
    "errors.BILLING_QUOTA_EXCEEDED":
      "You have reached your limit for this period.",
    "errors.BILLING_PROVIDER_UNAVAILABLE":
      "The payment provider is temporarily unavailable.",
    "errors.BILLING_TRIAL_ALREADY_USED": "You have already used your trial.",
    "errors.BILLING_NOTHING_TO_CANCEL":
      "You have no subscription to cancel.",
    "errors.BILLING_REFERRAL_CODE_INVALID": "This invite code is not valid.",
    "errors.BILLING_REFERRAL_SELF": "You cannot use your own invite code.",
    "errors.BILLING_REFERRAL_ALREADY_REDEEMED":
      "You have already used an invite code.",
    "errors.BILLING_REFERRAL_NOT_ELIGIBLE":
      "This account cannot use an invite code. A code can only be used in the first 14 days of the trial.",
    "errors.BILLING_INTERNAL_ERROR": "Something went wrong. Please try again.",
    "errors.DASHBOARD_NO_DATA": "There is no data for your dashboard yet.",
    "errors.DASHBOARD_INTERNAL_ERROR": "Something went wrong. Please try again.",
    "errors.NUTRITION_SCAN_FAILED":
      "We could not recognise the food. Please try another photo.",
    "errors.NUTRITION_IMAGE_TOO_LARGE":
      "That image is too large. Please choose a smaller one.",
    "errors.NUTRITION_IMAGE_UNSUPPORTED": "That image format is not supported.",
    "errors.NUTRITION_SCAN_NOT_FOUND": "That scan could not be found.",
    "errors.NUTRITION_MEAL_NOT_FOUND": "That meal could not be found.",
    "errors.NUTRITION_PLAN_NOT_FOUND": "Your meal plan could not be found.",
    "errors.NUTRITION_PLAN_INFEASIBLE":
      "A meal plan cannot be built with these choices.",
    "errors.NUTRITION_NO_TARGET": "There is no nutrition target yet.",
    "errors.NUTRITION_INTERNAL_ERROR": "Something went wrong. Please try again.",
    "errors.COACH_SESSION_NOT_FOUND": "That session could not be found.",
    "errors.COACH_EXERCISE_NOT_FOUND": "That exercise could not be found.",
    "errors.COACH_METRICS_OUT_OF_RANGE": "Those metrics are out of range.",
    "errors.COACH_NO_PLAN": "There is no training plan yet.",
    "errors.COACH_AI_UNAVAILABLE":
      "The AI coach is busy. Please try again later.",
    "errors.COACH_CONVERSATION_NOT_FOUND":
      "That conversation could not be found.",
    "errors.COACH_MESSAGE_TOO_LONG":
      "Your question is too long. Please shorten it.",
    "errors.COACH_RATE_LIMITED":
      "You are asking a lot. Please wait a moment.",
    "errors.COACH_INTERNAL_ERROR": "Something went wrong. Please try again.",
    "errors.API_TIMEOUT":
      "The request took too long. Please try again.",
    "errors.ONBOARDING_INCOMPLETE": "You have not finished the setup yet.",
    "errors.ONBOARDING_ALREADY_COMPLETED": "You have already finished the setup.",
    "errors.PLAN_GENERATION_FAILED":
      "The plan could not be created. Please try again.",
    "errors.ONBOARDING_INTERNAL_ERROR": "Something went wrong. Please try again.",
    "errors.SCHEDULE_ITEM_NOT_FOUND": "That schedule item could not be found.",
    "errors.SCHEDULE_CONFLICT": "That item conflicts with another one.",
    "errors.SCHEDULE_LOCKED": "That item is locked.",
    "errors.SCHEDULE_ITEM_ALREADY_COMPLETED":
      "You have already completed that item.",
    "errors.SCHEDULE_NO_ALTERNATIVE":
      "No other exercise fits in place of this one yet.",
    "errors.SCHEDULE_INTERNAL_ERROR": "Something went wrong. Please try again.",
    "errors.REPORT_NOT_FOUND": "That report could not be found.",
    "errors.REPORT_INTERNAL_ERROR": "Something went wrong. Please try again.",
  },
} as const;
