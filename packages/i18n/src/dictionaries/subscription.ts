/**
 * The subscription copy of AIVO.
 *
 * AIVO is a Vietnam-first product: the prices are in đồng and the copy never
 * hides a price behind a currency the user has to convert. The paywall copy
 * always says what the user already used and what the next plan gives, so
 * the upgrade is an informed decision.
 */

/**
 * A copy key of the subscription dictionary.
 *
 * The keys are listed one by one so that a client that reads a key of the
 * catalogue gets a key the translator of the interface accepts.
 */
export type SubscriptionCopyKey =
  | "subscription.feature.aiCoach"
  | "subscription.feature.nutritionScan"
  | "subscription.feature.nutritionReport"
  | "subscription.feature.mealRecommendation"
  | "subscription.feature.mealPlan"
  | "subscription.feature.mealReplacement"
  | "subscription.feature.aiSchedule"
  | "subscription.feature.adaptiveSchedule"
  | "subscription.feature.advancedAnalytics"
  | "subscription.feature.aiWeeklyReport"
  | "subscription.feature.healthAi"
  | "subscription.feature.aiExplanation"
  | "subscription.feature.historyDays"
  | "subscription.plan.free.tagline"
  | "subscription.plan.plus.tagline"
  | "subscription.plan.pro.tagline";
export const subscription = {
  vi: {
    "subscription.title": "Gói của bạn",
    "subscription.subtitle": "Chọn gói phù hợp với mục tiêu của bạn.",
    "subscription.loading": "Đang tải thông tin gói...",
    "subscription.loadFailed": "Không tải được thông tin gói",
    "subscription.retry": "Thử lại",
    "subscription.currentPlan": "Gói hiện tại",
    "subscription.plan.free": "AIVO Free",
    "subscription.plan.plus": "AIVO Plus",
    "subscription.plan.pro": "AIVO Pro",
    "subscription.plan.free.tagline": "Xây dựng thói quen lành mạnh",
    "subscription.plan.plus.tagline": "Lập kế hoạch và theo dõi chuyên sâu",
    "subscription.plan.pro.tagline": "Nhiều lượt trợ lý AI hơn cho mọi mục tiêu",
    "subscription.price.monthly": "{price} / tháng",
    "subscription.price.annual": "{price} / năm",
    "subscription.price.free": "Miễn phí",
    "subscription.price.annualSaving": "Tiết kiệm {saving} mỗi năm",
    "subscription.billing.monthly": "Tháng",
    "subscription.billing.annual": "Năm",
    "subscription.billing.label": "Chu kỳ thanh toán",
    "subscription.status.free": "Miễn phí",
    "subscription.status.trialing": "Đang dùng thử Pro",
    "subscription.status.active": "Đang hoạt động",
    "subscription.status.past_due": "Cần cập nhật thanh toán",
    "subscription.status.expired": "Đã hết hạn",
    "subscription.status.canceled": "Đã huỷ",
    "subscription.trial.title": "Dùng thử AIVO Pro",
    "subscription.trial.chip": "Đang dùng thử AIVO Pro · còn {days} ngày",
    "subscription.trial.active": "Bạn đang dùng thử AIVO Pro, còn {days} ngày.",
    "subscription.trial.expired": "Thời gian dùng thử AIVO Pro của bạn đã kết thúc.",
    "subscription.trial.available": "Bạn có {days} ngày dùng thử AIVO Pro miễn phí.",
    "subscription.trial.startsAfterOnboarding": "Thời gian dùng thử bắt đầu ngay khi bạn hoàn tất thiết lập.",
    "subscription.usage.title": "Mức sử dụng",
    "subscription.usage.subtitle": "Mỗi tính năng được tính lại theo chu kỳ riêng.",
    "subscription.usage.used": "Đã dùng",
    "subscription.usage.remaining": "Còn lại",
    "subscription.usage.resetsAt": "Tính lại {date}",
    "subscription.usage.unlimited": "Không giới hạn",
    "subscription.entitlements.title": "Tính năng trong gói",
    "subscription.entitlements.subtitle":
      "Những tính năng gói của bạn đang mở, và những tính năng cần nâng cấp.",
    "subscription.entitlements.included": "Đã có",
    "subscription.entitlements.locked": "Cần nâng cấp",
    "subscription.entitlements.unlimited": "Không giới hạn",
    "subscription.entitlements.perMonth": "{count} / tháng",
    "subscription.entitlements.perWeek": "{count} / tuần",
    "subscription.entitlements.perDay": "{count} / ngày",
    "subscription.entitlements.historyDays": "{count} ngày gần nhất",
    "subscription.entitlements.total": "{count} lượt",
    "subscription.paywall.title": "Nâng cấp gói của bạn",
    "subscription.paywall.featureLocked":
      "Tính năng này cần một gói của AIVO. Bạn có thể nâng cấp bất cứ lúc nào.",
    "subscription.paywall.quotaExceeded":
      "Bạn đã dùng hết mức của tính năng này trong chu kỳ này. Nâng cấp để dùng tiếp.",
    "subscription.paywall.cta": "Xem các gói",
    "subscription.feature.aiCoach": "Trợ lý AI",
    "subscription.feature.nutritionScan": "Quét món ăn bằng AI",
    "subscription.feature.nutritionReport":
      "Ảnh món ăn và báo cáo dinh dưỡng bằng AI",
    "subscription.feature.mealRecommendation": "Gợi ý bữa ăn",
    "subscription.feature.mealPlan": "Kế hoạch bữa ăn",
    "subscription.feature.mealReplacement": "Đổi món trong kế hoạch",
    "subscription.feature.aiSchedule": "Tạo lịch tập bằng AI",
    "subscription.feature.adaptiveSchedule": "Lịch tự điều chỉnh",
    "subscription.feature.advancedAnalytics": "Phân tích nâng cao",
    "subscription.feature.aiWeeklyReport": "Báo cáo tuần đầy đủ",
    "subscription.feature.healthAi": "Trợ lý sức khoẻ AI",
    "subscription.feature.aiExplanation": "Giải thích bằng AI",
    "subscription.feature.historyDays": "Lịch sử phân tích",
    "subscription.action.upgrade": "Nâng cấp",
    "subscription.action.choose": "Chọn gói này",
    "subscription.action.current": "Gói hiện tại",
    "subscription.action.cancel": "Huỷ gói",
    "subscription.action.resume": "Tiếp tục gói",
    "subscription.action.manage": "Quản lý thanh toán",
    "subscription.action.restore": "Khôi phục giao dịch",
    "subscription.action.learnMore": "Tìm hiểu thêm",
    "subscription.cancel.title": "Huỷ gói của bạn?",
    "subscription.cancel.body":
      "Bạn vẫn dùng đầy đủ tính năng đến hết chu kỳ đã trả. Lịch sử của bạn không bị xoá.",
    "subscription.cancel.confirm": "Huỷ gói",
    "subscription.cancel.keep": "Giữ gói",
    "subscription.cancel.scheduled": "Gói của bạn sẽ hết hạn vào {date}.",
    "subscription.provider.unavailable":
      "Hiện chưa mở thanh toán trực tuyến. Dữ liệu của bạn vẫn an toàn.",
    "subscription.beta.title": "Phiên bản beta",
    "subscription.beta.body":
      "AIVO đang trong giai đoạn beta nên chưa nhận thanh toán. Bạn vẫn dùng được gói hiện tại, và tài khoản mới được dùng thử AIVO Pro miễn phí.",
    "subscription.beta.close": "Đã hiểu",
    "subscription.mobile.webNote":
      "Nâng cấp tại web AIVO. Gói của bạn sẽ tự cập nhật trong ứng dụng.",
    "subscription.action.renew": "Gia hạn",
    "subscription.price.perMonth": "≈ {price} / tháng",
    "subscription.payment.methods":
      "Thanh toán qua SePay: chuyển khoản VietQR, NAPAS hoặc thẻ. Không tự động gia hạn.",
    "subscription.payment.redirecting": "Đang chuyển đến trang thanh toán...",
    "subscription.payment.success":
      "Thanh toán thành công. Gói của bạn sẽ được kích hoạt trong giây lát.",
    "subscription.payment.error":
      "Thanh toán chưa thành công. Vui lòng thử lại hoặc chọn phương thức khác.",
    "subscription.payment.cancel": "Bạn đã huỷ thanh toán. Gói hiện tại không thay đổi.",
    "subscription.payment.prepaid":
      "Gói trả trước, dùng đến {date}. Mua thêm chu kỳ để gia hạn.",
    "subscription.error.featureLocked":
      "Tính năng này cần một gói của AIVO. Bạn có thể nâng cấp bất cứ lúc nào.",
    "subscription.error.quotaExceeded":
      "Bạn đã dùng hết mức của tính năng này trong chu kỳ này. Nâng cấp để dùng tiếp.",
    "subscription.error.internal": "Đã có lỗi xảy ra. Vui lòng thử lại.",
    "subscription.plan.expiredBadge": "Đã hết hạn",
    "subscription.plan.expiredNote":
      "Thời hạn Pro đã kết thúc vào {date}.",
    "subscription.plan.historyQuota": "Lịch sử phân tích hình ảnh AI",
    "subscription.plan.historyQuotaValue": "{used} / {limit} lượt",
    "subscription.plan.historyQuotaResets":
      "Làm mới miễn phí vào {date}.",
    "subscription.plan.upgrade": "Nâng cấp Pro",
    "subscription.plan.cancelRenewal": "Huỷ gia hạn",
    "subscription.proBenefits.title": "Đặc quyền AIVO Pro",
    "subscription.proBenefits.unlockAll": "Mở khóa toàn bộ",
    "subscription.proBenefits.scanTitle": "Quét Calo & Dinh dưỡng không giới hạn",
    "subscription.proBenefits.scanBody":
      "Phân tích đa nguyên liệu chuẩn xác qua camera AI chỉ trong vài giây.",
    "subscription.proBenefits.formTitle": "Chấm điểm tư thế tập luyện Real-Time",
    "subscription.proBenefits.formBody":
      "Cảnh báo sai tư thế phòng ngừa chấn thương cột sống và khớp gối.",
    "subscription.proBenefits.reportTitle": "Báo cáo Sinh trắc học & Lịch thích ứng",
    "subscription.proBenefits.reportBody":
      "Tự động cân bằng chế độ ăn khi bạn vận động nhiều hơn bình thường.",
  },
  en: {
    "subscription.title": "Your plan",
    "subscription.subtitle": "Choose the plan that fits your goal.",
    "subscription.loading": "Loading your plan...",
    "subscription.loadFailed": "Could not load your plan",
    "subscription.retry": "Try again",
    "subscription.currentPlan": "Current plan",
    "subscription.plan.free": "AIVO Free",
    "subscription.plan.plus": "AIVO Plus",
    "subscription.plan.pro": "AIVO Pro",
    "subscription.plan.free.tagline": "Build healthy habits",
    "subscription.plan.plus.tagline": "Plan and track in depth",
    "subscription.plan.pro.tagline": "More AI coaching for every goal",
    "subscription.price.monthly": "{price} / month",
    "subscription.price.annual": "{price} / year",
    "subscription.price.free": "Free",
    "subscription.price.annualSaving": "Save {saving} a year",
    "subscription.billing.monthly": "Monthly",
    "subscription.billing.annual": "Yearly",
    "subscription.billing.label": "Billing period",
    "subscription.status.free": "Free",
    "subscription.status.trialing": "Pro trial running",
    "subscription.status.active": "Active",
    "subscription.status.past_due": "Payment needs attention",
    "subscription.status.expired": "Expired",
    "subscription.status.canceled": "Canceled",
    "subscription.trial.title": "AIVO Pro trial",
    "subscription.trial.chip": "AIVO Pro trial · {days} days left",
    "subscription.trial.active": "You are trialing AIVO Pro, {days} days left.",
    "subscription.trial.expired": "Your AIVO Pro trial is over.",
    "subscription.trial.available": "You have {days} days of AIVO Pro for free.",
    "subscription.trial.startsAfterOnboarding":
      "The trial starts as soon as you complete your plan.",
    "subscription.usage.title": "Usage",
    "subscription.usage.subtitle":
      "Every feature counts in its own period.",
    "subscription.usage.used": "Used",
    "subscription.usage.remaining": "Left",
    "subscription.usage.resetsAt": "Resets {date}",
    "subscription.usage.unlimited": "Unlimited",
    "subscription.entitlements.title": "Features in your plan",
    "subscription.entitlements.subtitle":
      "What your plan unlocks today, and what needs an upgrade.",
    "subscription.entitlements.included": "Included",
    "subscription.entitlements.locked": "Needs an upgrade",
    "subscription.entitlements.unlimited": "Unlimited",
    "subscription.entitlements.perMonth": "{count} / month",
    "subscription.entitlements.perWeek": "{count} / week",
    "subscription.entitlements.perDay": "{count} / day",
    "subscription.entitlements.historyDays": "Last {count} days",
    "subscription.entitlements.total": "{count} uses",
    "subscription.paywall.title": "Upgrade your plan",
    "subscription.paywall.featureLocked":
      "This feature needs an AIVO plan. You can upgrade at any time.",
    "subscription.paywall.quotaExceeded":
      "You used up the limit of this feature for this period. Upgrade to keep going.",
    "subscription.paywall.cta": "See the plans",
    "subscription.feature.aiCoach": "AI Coach",
    "subscription.feature.nutritionScan": "AI food scan",
    "subscription.feature.nutritionReport": "Food photos and AI nutrition reports",
    "subscription.feature.mealRecommendation": "Meal recommendations",
    "subscription.feature.mealPlan": "Meal planning",
    "subscription.feature.mealReplacement": "Meal replacement",
    "subscription.feature.aiSchedule": "AI schedule generation",
    "subscription.feature.adaptiveSchedule": "Adaptive schedule",
    "subscription.feature.advancedAnalytics": "Advanced analytics",
    "subscription.feature.aiWeeklyReport": "Full weekly report",
    "subscription.feature.healthAi": "AI health assistant",
    "subscription.feature.aiExplanation": "AI explanations",
    "subscription.feature.historyDays": "Analysis history",
    "subscription.action.upgrade": "Upgrade",
    "subscription.action.choose": "Choose this plan",
    "subscription.action.current": "Current plan",
    "subscription.action.cancel": "Cancel plan",
    "subscription.action.resume": "Resume plan",
    "subscription.action.manage": "Manage payment",
    "subscription.action.restore": "Restore purchases",
    "subscription.action.learnMore": "Learn more",
    "subscription.cancel.title": "Cancel your plan?",
    "subscription.cancel.body":
      "You keep every feature until the end of the period you paid for. Your history is never deleted.",
    "subscription.cancel.confirm": "Cancel plan",
    "subscription.cancel.keep": "Keep plan",
    "subscription.cancel.scheduled": "Your plan ends on {date}.",
    "subscription.provider.unavailable":
      "Online payment is not available yet. Your data is safe.",
    "subscription.beta.title": "Beta version",
    "subscription.beta.body":
      "AIVO is in beta and does not take payments yet. You keep your current plan, and new accounts get a free AIVO Pro trial.",
    "subscription.beta.close": "Got it",
    "subscription.mobile.webNote":
      "Upgrade on the AIVO website. Your plan updates in the app automatically.",
    "subscription.action.renew": "Renew",
    "subscription.price.perMonth": "≈ {price} / month",
    "subscription.payment.methods":
      "Paid through SePay: VietQR transfer, NAPAS or card. No automatic renewal.",
    "subscription.payment.redirecting": "Opening the payment page...",
    "subscription.payment.success":
      "Payment received. Your plan will be active in a moment.",
    "subscription.payment.error":
      "The payment did not go through. Please try again or pick another method.",
    "subscription.payment.cancel": "You canceled the payment. Your plan did not change.",
    "subscription.payment.prepaid":
      "Prepaid plan, active until {date}. Buy another period to renew.",
    "subscription.error.featureLocked":
      "This feature needs an AIVO plan. You can upgrade at any time.",
    "subscription.error.quotaExceeded":
      "You used up the limit of this feature for this period. Upgrade to keep going.",
    "subscription.error.internal": "Something went wrong. Please try again.",
    "subscription.plan.expiredBadge": "Expired",
    "subscription.plan.expiredNote": "Your Pro period ended on {date}.",
    "subscription.plan.historyQuota": "AI image analysis history",
    "subscription.plan.historyQuotaValue": "{used} / {limit} uses",
    "subscription.plan.historyQuotaResets": "Refreshes for free on {date}.",
    "subscription.plan.upgrade": "Upgrade to Pro",
    "subscription.plan.cancelRenewal": "Cancel renewal",
    "subscription.proBenefits.title": "AIVO Pro privileges",
    "subscription.proBenefits.unlockAll": "Unlocks everything",
    "subscription.proBenefits.scanTitle": "Unlimited calorie & nutrition scan",
    "subscription.proBenefits.scanBody":
      "Accurate multi-ingredient analysis through the AI camera in a few seconds.",
    "subscription.proBenefits.formTitle": "Real-time exercise form scoring",
    "subscription.proBenefits.formBody":
      "Form warnings that prevent injuries to your spine and your knees.",
    "subscription.proBenefits.reportTitle": "Body reports & adaptive schedule",
    "subscription.proBenefits.reportBody":
      "Your meals balance themselves when you train more than usual.",
  },
} as const;

/**
 * The copy key of a feature of the catalogue.
 *
 * A feature that the dictionary does not mention falls back to its own name,
 * so a new feature never breaks the interface.
 */
export function subscriptionFeatureKey(
  feature: string,
): SubscriptionCopyKey | null {
  const known: Record<string, SubscriptionCopyKey> = {
    AI_COACH: "subscription.feature.aiCoach",
    NUTRITION_SCAN: "subscription.feature.nutritionScan",
    NUTRITION_REPORT: "subscription.feature.nutritionReport",
    MEAL_RECOMMENDATION: "subscription.feature.mealRecommendation",
    MEAL_PLAN: "subscription.feature.mealPlan",
    MEAL_REPLACEMENT: "subscription.feature.mealReplacement",
    AI_SCHEDULE: "subscription.feature.aiSchedule",
    ADAPTIVE_SCHEDULE: "subscription.feature.adaptiveSchedule",
    ADVANCED_ANALYTICS: "subscription.feature.advancedAnalytics",
    AI_WEEKLY_REPORT: "subscription.feature.aiWeeklyReport",
    HEALTH_AI: "subscription.feature.healthAi",
    AI_EXPLANATION: "subscription.feature.aiExplanation",
    HISTORY_DAYS: "subscription.feature.historyDays",
  };

  return known[feature] ?? null;
}

/**
 * The copy key of the tagline of a plan.
 */
export function subscriptionPlanTaglineKey(
  plan: string,
): SubscriptionCopyKey | null {
  const known: Record<string, SubscriptionCopyKey> = {
    FREE: "subscription.plan.free.tagline",
    PLUS: "subscription.plan.plus.tagline",
    PRO: "subscription.plan.pro.tagline",
  };

  return known[plan] ?? null;
}
