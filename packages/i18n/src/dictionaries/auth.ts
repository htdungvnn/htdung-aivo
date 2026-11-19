/**
 * The authentication copy of AIVO.
 *
 * The sign-in methods themselves are never translated: Google, Facebook and
 * the email one-time code are the same everywhere. Only the words AIVO owns
 * are translated.
 */
export const auth = {
  vi: {
    "auth.yourAiHealthCoach": "Trợ lý sức khoẻ AI của bạn",
    "auth.continueWithGoogle": "Tiếp tục với Google",
    "auth.continueWithFacebook": "Tiếp tục với Facebook",
    "auth.continueWithEmail": "Tiếp tục bằng email",
    "auth.emailMeACode": "Gửi cho tôi mã qua email",
    "auth.emailLabel": "Email",
    "auth.emailPlaceholder": "ban@example.com",
    "auth.or": "hoặc",
    "auth.sending": "Đang gửi...",
    "auth.verifying": "Đang xác thực...",
    "auth.verify": "Xác thực",
    "auth.resendCode": "Gửi lại mã",
    "auth.resendCodeIn": "Gửi lại mã sau {seconds}s",
    "auth.changeEmail": "Đổi email khác",
    "auth.checkYourEmail": "Kiểm tra email của bạn",
    "auth.checkYourInbox": "Kiểm tra hộp thư",
    "auth.weSentCodeTo": "Chúng tôi đã gửi mã 6 chữ số đến {email}.",
    "auth.weSentYouCode": "Chúng tôi đã gửi cho bạn mã 6 chữ số.",
    "auth.verificationCodeLabel": "Mã xác thực",
    "auth.invalidEmail": "Vui lòng nhập một địa chỉ email hợp lệ.",
    "auth.invalidCode": "Mã xác thực không hợp lệ.",
    "auth.legal": "Khi tiếp tục, bạn đồng ý với Điều khoản dịch vụ và Chính sách bảo mật của AIVO.",
    "auth.backToApp": "Quay lại ứng dụng",
    "auth.signOut": "Đăng xuất",
    "auth.signingOut": "Đang đăng xuất...",
    "auth.signOutFailed": "Chưa đăng xuất được. Vui lòng thử lại.",
    "auth.welcomeToAivo": "Chào mừng đến với AIVO",
    "auth.useDifferentEmail": "Dùng email khác",
    "auth.backToSignIn": "Quay lại đăng nhập",
    "auth.stillSignedIn":
      "Liên kết này đã hết hạn hoặc đã được dùng. Bạn vẫn đang đăng nhập như trước.",
    "auth.error.INVALID_REQUEST": "Yêu cầu không hợp lệ. Vui lòng thử lại.",
    "auth.error.RATE_LIMITED":
      "Bạn đã yêu cầu quá nhiều lần. Vui lòng thử lại sau ít phút.",
    "auth.error.OTP_INVALID": "Mã xác thực không đúng.",
    "auth.error.OTP_EXPIRED": "Mã xác thực đã hết hạn. Hãy yêu cầu mã mới.",
    "auth.error.OTP_ATTEMPTS_EXCEEDED":
      "Bạn đã nhập sai mã quá nhiều lần. Hãy yêu cầu mã mới.",
    "auth.error.OAUTH_FAILED": "Đăng nhập không thành công. Vui lòng thử lại.",
    "auth.error.OAUTH_STATE_INVALID":
      "Phiên đăng nhập không hợp lệ. Hãy thử lại.",
    "auth.error.SESSION_INVALID": "Bạn chưa đăng nhập.",
    "auth.error.SESSION_EXPIRED":
      "Phiên của bạn đã hết hạn. Hãy đăng nhập lại.",
    "auth.error.AUTH_INTERNAL_ERROR": "Đã xảy ra lỗi. Vui lòng thử lại.",
  },
  en: {
    "auth.yourAiHealthCoach": "Your AI health coach",
    "auth.continueWithGoogle": "Continue with Google",
    "auth.continueWithFacebook": "Continue with Facebook",
    "auth.continueWithEmail": "Continue with Email",
    "auth.emailMeACode": "Email me a code",
    "auth.emailLabel": "Email",
    "auth.emailPlaceholder": "you@example.com",
    "auth.or": "or",
    "auth.sending": "Sending...",
    "auth.verifying": "Verifying...",
    "auth.verify": "Verify",
    "auth.resendCode": "Resend code",
    "auth.resendCodeIn": "Resend code in {seconds}s",
    "auth.changeEmail": "Change email",
    "auth.checkYourEmail": "Check your email",
    "auth.checkYourInbox": "Check your inbox",
    "auth.weSentCodeTo": "We sent a 6-digit code to {email}.",
    "auth.weSentYouCode": "We sent you a 6-digit code.",
    "auth.verificationCodeLabel": "Verification code",
    "auth.invalidEmail": "Please enter a valid email address.",
    "auth.invalidCode": "The verification code is not valid.",
    "auth.legal":
      "By continuing, you agree to the Terms of Service and Privacy Policy.",
    "auth.backToApp": "Back to the app",
    "auth.signOut": "Sign out",
    "auth.signingOut": "Signing out...",
    "auth.signOutFailed": "You could not be signed out. Please try again.",
    "auth.welcomeToAivo": "Welcome to AIVO",
    "auth.useDifferentEmail": "Use a different email",
    "auth.backToSignIn": "Back to sign in",
    "auth.stillSignedIn":
      "This link expired or was already used. You are still signed in.",
    "auth.error.INVALID_REQUEST": "That request was not valid.",
    "auth.error.RATE_LIMITED":
      "You have asked for too many codes. Please try again in a moment.",
    "auth.error.OTP_INVALID": "That verification code is not correct.",
    "auth.error.OTP_EXPIRED":
      "That verification code has expired. Please request a new one.",
    "auth.error.OTP_ATTEMPTS_EXCEEDED":
      "You have entered the wrong code too many times. Please request a new one.",
    "auth.error.OAUTH_FAILED": "Signing in with that provider failed.",
    "auth.error.OAUTH_STATE_INVALID":
      "That sign-in session was not valid. Please try again.",
    "auth.error.SESSION_INVALID": "You are not signed in.",
    "auth.error.SESSION_EXPIRED":
      "Your session has expired. Please sign in again.",
    "auth.error.AUTH_INTERNAL_ERROR": "Something went wrong. Please try again.",
  },
} as const;
