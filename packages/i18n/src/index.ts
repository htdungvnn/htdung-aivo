/**
 * The Vietnamese copy.
 *
 * The API never returns a sentence the user reads, so every string the
 * clients render lives here.
 */

export const vi = {
  common: {
    appName: "AIVO",
    or: "hoặc",
  },
  icons: {
    mail: "\u2709",
    check: "\u2713",
    arrow: "\u2192",
    lock: "\u26A0",
  },
  login: {
    webTitle: "Chào mừng trở lại",
    webSubtitle:
      "Đăng nhập để tiếp tục theo dõi sức khỏe & lộ trình thông minh",
    mobileTitle: "Đăng nhập AIVO",
    mobileSubtitle: "Nhập email để nhận mã xác thực OTP",

    continueWithGoogle: "Tiếp tục với Google",
    continueWithFacebook: "Tiếp tục với Facebook",
    orWithEmailOtp: "hoặc với Email OTP",
    or: "HOẶC",

    emailLabel: "Email nhận mã OTP",
    emailLabelMobile: "Địa chỉ Email",
    emailPlaceholder: "name@example.com",

    otpLabel: "Mã xác thực OTP (6 chữ số)",
    otpLabelMobile: "Mã xác thực OTP",
    otpPlaceholder: "Nhập 6 chữ số",
    otpPlaceholderMobile: "••••••",
    otpDigits: "6 chữ số",

    sendOtp: "Gửi mã qua Email",
    sendOtpMobile: "Gửi mã OTP",
    submit: "Đăng nhập với OTP",
    submitMobile: "Xác nhận đăng nhập",

    securityNote:
      "Dữ liệu sinh trắc & y tế được mã hoá 256-bit chuẩn ISO/IEC 27001",
    legalTerms: "Điều khoản dịch vụ",
    legalPrivacy: "Chính sách quyền riêng tư",
    legalSupport: "Hỗ trợ kỹ thuật",
    legalConsent: (appName: string) =>
      `Bằng việc đăng nhập, bạn đồng ý với Điều khoản dịch vụ và Chính sách quyền riêng tư của ${appName}.`,
  },
  errors: {
    emailRequired: "Nhập email để nhận mã.",
    emailInvalid: "Email không hợp lệ.",
    otpRequired: "Nhập mã 6 chữ số.",
    otpInvalid: "Mã không đúng hoặc đã hết hạn.",
    rateLimited: "Quá nhiều lần thử. Hãy thử lại sau.",
    networkError: "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.",
    providerUnavailable: "Phương thức đăng nhập này chưa khả dụng.",
    invalidCredential: "Không xác thực được thông tin đăng nhập.",
    unexpected: "Đã xảy ra lỗi. Vui lòng thử lại.",
    otpSent: "Mã OTP đã được gửi. Kiểm tra hộp thư của bạn.",
    otpResendIn: (seconds: number) =>
      `Gửi lại mã sau ${Math.max(0, Math.ceil(seconds))} giây`,
  },
} as const;

export type Dictionary = typeof vi;
