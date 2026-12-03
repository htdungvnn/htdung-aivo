/**
 * The landing page copy of AIVO.
 *
 * The landing page is the one surface that has to work in two languages at
 * once without feeling translated: the Vietnamese reads like a Vietnamese
 * brand wrote it, and the English keeps the wording the page was written in.
 *
 * The numbers of the illustrations are an example, and the page says so
 * (`landing.cleanHeroPreviewNote`). The prices are never written here: the
 * pricing section reads them from the catalogue of the API.
 */
export const landing = {
  vi: {
    "landing.brandTagline": "AI Health Adaptive",
    "landing.inputNutrition": "Dinh dưỡng",
    "landing.inputTraining": "Tập luyện",
    "landing.inputAiCoachDetail": "Cần điều chỉnh gì tiếp theo",
    "landing.oneAdaptivePlan": "Một kế hoạch thích ứng",
    "landing.userMessage": "Hôm nay mình không có nhiều năng lượng.",
    "landing.aivoMessage":
      "Vậy hôm nay mình tập nhẹ hơn nhé. Mình đã giảm khối lượng tập nhưng vẫn giữ nguyên mục tiêu dinh dưỡng của bạn.",
    "landing.addMeal": "Thêm bữa ăn",
    "landing.todaysWorkout": "Buổi tập trong ngày",
    "landing.protein": "Protein",
    "landing.carbs": "Tinh bột",
    "landing.fat": "Chất béo",
    "landing.caloriesPerDay": "Calo mỗi ngày",
    "landing.pricingCtaPlus": "Bắt đầu, dùng thử Pro {days} ngày",
    "landing.pricingCtaPro": "Dùng thử Pro {days} ngày miễn phí",
    "landing.pricingEyebrow": "Bảng giá",
    "landing.pricingHeading": "Bắt đầu miễn phí. Nâng cấp khi bạn cần.",
    "landing.pricingLead":
      "Gói nào cũng có kế hoạch cá nhân và theo dõi tiến độ. Gói trả phí có thêm lượt dùng AI và kế hoạch bữa ăn.",
    "landing.pricingIntervalLabel": "Chu kỳ thanh toán",
    "landing.pricingMonthly": "Theo tháng",
    "landing.pricingAnnual": "Theo năm",
    "landing.pricingPerMonth": "/ tháng",
    "landing.pricingPerYear": "/ năm",
    "landing.pricingRecommended": "Đề xuất",
    "landing.pricingTrial":
      "Tài khoản mới được dùng thử AIVO Pro {days} ngày sau khi hoàn tất thiết lập, không cần thẻ.",
    "landing.pricingPaymentNote":
      "AIVO chưa nhận thanh toán trực tuyến. Bạn có thể bắt đầu miễn phí và dùng thử Pro ngay.",
    "landing.pricingLoading": "Đang tải bảng giá...",
    "landing.pricingFailed": "Không tải được bảng giá.",
    "landing.footerFoodCalories": "Calo món Việt",
    "landing.madeInVietnam": "Phát triển tại Việt Nam",
    "landing.footerProduct": "Sản phẩm",
    "landing.footerGetStarted": "Bắt đầu",
    "landing.footerYourAiWellnessCompanion": "Người bạn đồng hành sức khoẻ AI.",
    "landing.todaysPlan": "Kế hoạch hôm nay",
    "landing.aiCoachCard": "Trợ lý AI",
    "landing.aiCoachCardBody":
      "Đêm qua bạn ngủ ít hơn. Mình đã điều chỉnh khối lượng tập hôm nay.",
    "landing.node3Label": "Động cơ",
    "landing.node3Title": "Engine AIVO",
    "landing.node4Label": "Kế hoạch",
    "landing.footerDisclaimer":
      "AIVO là trợ lý sức khoẻ, không thay thế bác sĩ. Với thai khoản, thai sản hoặc bệnh nền, hãy hỏi bác sĩ trước.",
    "landing.faqHeading": "Câu hỏi thường gặp về gói đăng ký",
    "landing.faq1Question": "Dùng thử Pro hoạt động như thế nào?",
    "landing.faq1Answer":
      "Bạn được trải nghiệm toàn bộ tính năng Pro ngay sau khi đăng ký mà không cần nhập thẻ ngân hàng. Sau thời gian dùng thử, tài khoản sẽ tự động chuyển về gói Miễn phí nếu bạn chưa nâng cấp.",
    "landing.faq2Question":
      "AIVO hỗ trợ các hình thức thanh toán nào tại Việt Nam?",
    "landing.faq2Answer":
      "AIVO hỗ trợ chuyển khoản ngân hàng qua mã QR VietQR, ví MoMo, ZaloPay, cũng như thanh toán In-App qua Apple App Store và Google Play.",
    "landing.footerMadeWith": "Dựng bởi một người Việt, với AI.",

    /* The Clean Utility landing page. */
    "landing.cleanEyebrow": "AIVO đã sẵn sàng • Hỗ trợ tiếng Việt",
    "landing.cleanHeadlineLine1": "Sức khỏe & Vóc dáng tối ưu.",
    "landing.cleanHeadlineLine2": "Được điều chỉnh riêng cho bạn mỗi ngày.",
    "landing.cleanSubtitle":
      "Trợ lý AI phân tích dinh dưỡng món Việt, nhận diện tư thế bài tập và tự động thích ứng với lịch trình bận rộn của bạn.",
    "landing.cleanPrimaryCta": "Bắt đầu miễn phí",
    "landing.cleanSecondaryCta": "Xem bảng giá",
    "landing.cleanTrialNote": "Dùng thử Pro {days} ngày • Không cần thẻ",
    "landing.cleanHeroPreviewNote": "Ảnh chụp màn hình minh hoạ",

    /* The metrics bar. Every number is a real fact of the product. */
    "landing.metricRegionsValue": "3",
    "landing.metricRegionsLabel": "miền, một thư viện",
    "landing.metricDishesLabel": "món Việt trong thư viện",
    "landing.metricExercisesLabel": "bài tập trong danh mục",

    /* The difference section. */
    "landing.differenceEyebrow": "Sự khác biệt cốt lõi",
    "landing.differenceHeading":
      "Ứng dụng thể hình quốc tế không hiểu lối sống Việt. AIVO thì có.",
    "landing.differenceLead":
      "Không ép bạn ăn ức gà luộc nhạt nhẽo hay bắt bạn theo giáo án cứng nhắc. Chúng tôi xây dựng thuật toán dựa trên thực tế người Việt.",
    "landing.difference1Title": "Dinh dưỡng chuẩn món ăn Việt",
    "landing.difference1Body":
      "Ứng dụng thông thường chỉ nhận diện Salad, Burger hay Pasta. AIVO nhận diện từng bát Phở bò, đĩa Cơm tấm sườn bì chả, Bún chả hay Gỏi cuốn theo thư viện món ăn Việt của riêng nó.",
    "landing.difference1Check": "Đo bằng thư viện món Việt của AIVO",
    "landing.difference2Title": "Tự thích ứng theo lịch tăng ca",
    "landing.difference2Body":
      "Hôm nay phải làm thêm tới 20h? AIVO tự động nén bài tập 45 phút thành 20 phút cường độ phù hợp hoặc đổi sang phiên phục hồi giãn cơ nhẹ, để bạn không bỏ cuộc hay quá tải.",
    "landing.difference2Check": "Giữ được chuỗi ngày tập luyện",
    "landing.difference3Title": "Camera AI sửa tư thế trực tiếp",
    "landing.difference3Body":
      "Tập một mình tại nhà không còn nỗi lo chấn thương. Camera của AIVO theo dõi các điểm khớp trên cơ thể và nhắc tức thì bằng giọng nói: “Giữ thẳng lưng”, “Mở rộng gối”, “Xuống sâu hơn”.",
    "landing.difference3Check": "An toàn cột sống & khớp gối",
    "landing.differenceDisclaimer":
      "Dữ liệu dinh dưỡng được ước tính để tham khảo, hỗ trợ xây dựng lối sống lành mạnh, không thay thế tư vấn y khoa.",

    /* The feature showcase. */
    "landing.showcaseEyebrow": "Tính năng nổi bật",
    "landing.showcaseHeading": "Công nghệ phục vụ sức khỏe, đơn giản hoá từng phút trong ngày.",
    "landing.showcaseLead":
      "Bốn tính năng dùng chung một dữ liệu, nên chúng cộng hưởng sức mạnh của nhau.",
    "landing.showcase1Title": "Quét món ăn AI trong vài giây",
    "landing.showcase1Body":
      "Chụp đĩa thức ăn, AIVO nhận diện món Việt và tự tính calo cùng macro.",
    "landing.showcase1Alt": "Món ăn Việt được quét bởi AIVO",
    "landing.showcase2Title": "Trợ lý AI theo ngữ cảnh",
    "landing.showcase2Body":
      "Hội thoại như một huấn luyện viên cá nhân: giải đáp mệt mỏi và điều chỉnh bài tập theo kế hoạch của bạn.",
    "landing.showcase3Title": "Nhận diện góc quay & kỹ thuật tập",
    "landing.showcase3Body":
      "Camera AI hướng dẫn Squat, Lunge chuẩn từng góc độ, để bảo vệ cột sống và khớp gối.",
    "landing.showcase3Alt": "Sơ đồ cơ bắp của bài tập Squat",
    "landing.showcase4Title": "Lịch trình thích ứng theo thời gian thực",
    "landing.showcase4Body":
      "Phát hiện xung đột lịch trình và tự dời buổi tập, để chuỗi ngày không bị đứt.",
    "landing.showcaseMacroCalories": "Calo",
    "landing.showcaseMacroProtein": "Đạm",
    "landing.showcaseMacroCarbs": "Tinh bột",
    "landing.showcaseMacroFat": "Béo",

    /* The download banner. */
    "landing.downloadEyebrow": "Bắt đầu ngay",
    "landing.downloadHeading": "Sẵn sàng thay đổi vóc dáng ngay hôm nay?",
    "landing.downloadBody":
      "Bắt đầu với kế hoạch cá nhân, kế hoạch bữa ăn và trợ lý AI — tất cả trong một tài khoản.",
    "landing.downloadCta": "Tạo tài khoản miễn phí",
    "landing.downloadNote":
      "Ứng dụng AIVO dành cho iOS và Android đang được phát hành. Bạn có thể dùng AIVO ngay trên web.",
  },
  en: {
    "landing.brandTagline": "AI Health Adaptive",
    "landing.inputNutrition": "Nutrition",
    "landing.inputTraining": "Training",
    "landing.inputAiCoachDetail": "What adjusts next",
    "landing.oneAdaptivePlan": "One adaptive plan",
    "landing.userMessage": "I don't have much energy today.",
    "landing.aivoMessage":
      "Let's make today lighter. I've reduced your workout volume while keeping your nutrition target on track.",
    "landing.addMeal": "Add meal",
    "landing.todaysWorkout": "The day's workout",
    "landing.protein": "Protein",
    "landing.carbs": "Carbs",
    "landing.fat": "Fat",
    "landing.caloriesPerDay": "Calories per day",
    "landing.pricingCtaPlus": "Get started, try Pro free for {days} days",
    "landing.pricingCtaPro": "Try Pro free for {days} days",
    "landing.pricingEyebrow": "Pricing",
    "landing.pricingHeading": "Start free. Upgrade when you need more.",
    "landing.pricingLead":
      "Every plan includes your personal plan and progress tracking. Paid plans add more AI uses and meal planning.",
    "landing.pricingIntervalLabel": "Billing period",
    "landing.pricingMonthly": "Monthly",
    "landing.pricingAnnual": "Yearly",
    "landing.pricingPerMonth": "/ month",
    "landing.pricingPerYear": "/ year",
    "landing.pricingRecommended": "Recommended",
    "landing.pricingTrial":
      "New accounts get {days} days of AIVO Pro after setup, no card needed.",
    "landing.pricingPaymentNote":
      "AIVO does not take online payments yet. You can start free and try Pro right away.",
    "landing.pricingLoading": "Loading the prices...",
    "landing.pricingFailed": "The prices could not be loaded.",
    "landing.footerFoodCalories": "Vietnamese food calories",
    "landing.madeInVietnam": "Made in Vietnam",
    "landing.footerProduct": "Product",
    "landing.footerGetStarted": "Get started",
    "landing.footerYourAiWellnessCompanion": "Your AI wellness companion.",
    "landing.todaysPlan": "Today's plan",
    "landing.aiCoachCard": "AI Coach",
    "landing.aiCoachCardBody":
      "Your sleep was shorter last night. I adjusted today's workout volume.",
    "landing.node3Label": "Engine",
    "landing.node3Title": "The AIVO engine",
    "landing.node4Label": "Plan",
    "landing.footerDisclaimer":
      "AIVO is a wellness assistant, not a doctor. For pregnancy, injury or a chronic condition, ask your doctor first.",
    "landing.faqHeading": "Common questions about the subscription",
    "landing.faq1Question": "How does the Pro trial work?",
    "landing.faq1Answer":
      "You get every Pro feature right after signing up, without entering a bank card. When the trial ends, the account returns to the Free plan unless you upgrade.",
    "landing.faq2Question": "Which payment methods does AIVO support in Vietnam?",
    "landing.faq2Answer":
      "AIVO supports bank transfer over VietQR QR, MoMo, ZaloPay, and in-app payment through the Apple App Store and Google Play.",
    "landing.footerMadeWith": "Built by one Vietnamese developer, with AI.",

    /* The Clean Utility landing page. */
    "landing.cleanEyebrow": "AIVO is ready • Vietnamese support",
    "landing.cleanHeadlineLine1": "Health & body, optimised.",
    "landing.cleanHeadlineLine2": "Adjusted for you, every single day.",
    "landing.cleanSubtitle":
      "An AI companion that analyses Vietnamese nutrition, recognises your exercise form and adapts to your busy schedule.",
    "landing.cleanPrimaryCta": "Start free",
    "landing.cleanSecondaryCta": "See the pricing",
    "landing.cleanTrialNote": "Try Pro free for {days} days • No card needed",
    "landing.cleanHeroPreviewNote": "Illustrative screenshot",

    /* The metrics bar. Every number is a real fact of the product. */
    "landing.metricRegionsValue": "3",
    "landing.metricRegionsLabel": "regions, one library",
    "landing.metricDishesLabel": "Vietnamese dishes in the library",
    "landing.metricExercisesLabel": "exercises in the catalogue",

    /* The difference section. */
    "landing.differenceEyebrow": "The core difference",
    "landing.differenceHeading":
      "International fitness apps do not understand how Vietnam lives. AIVO does.",
    "landing.differenceLead":
      "No boiled chicken breast, no rigid programme. The algorithm is built on how Vietnamese people actually live.",
    "landing.difference1Title": "Nutrition built on Vietnamese dishes",
    "landing.difference1Body":
      "Most apps only recognise a salad, a burger or a pasta. AIVO recognises a bowl of phở bò, a plate of cơm tấm sườn bì chả, bún chả or gỏi cuốn against its own Vietnamese food library.",
    "landing.difference1Check": "Measured with the AIVO Vietnamese food library",
    "landing.difference2Title": "It adapts to the day you actually had",
    "landing.difference2Body":
      "Working until 8pm? AIVO compresses a 45 minute session into 20 minutes that fits, or swaps it for a light recovery session, so you never quit or overload.",
    "landing.difference2Check": "Your training streak survives",
    "landing.difference3Title": "A camera that corrects you live",
    "landing.difference3Body":
      "Training alone at home no longer means risking an injury. The AIVO camera tracks the joints of your body and tells you right away, by voice: “Keep your back straight”, “Open your knees”, “Go deeper”.",
    "landing.difference3Check": "Your spine and knees stay protected",
    "landing.differenceDisclaimer":
      "Nutrition values are estimates for reference, to support a healthy lifestyle. They do not replace medical advice.",

    /* The feature showcase. */
    "landing.showcaseEyebrow": "Standout features",
    "landing.showcaseHeading": "Health technology that simplifies every minute of your day.",
    "landing.showcaseLead":
      "Four features read the same data, so they make each other stronger.",
    "landing.showcase1Title": "AI food scanning in seconds",
    "landing.showcase1Body":
      "Photograph a dish and AIVO recognises the Vietnamese food and computes the calories and the macros.",
    "landing.showcase1Alt": "A Vietnamese dish being scanned by AIVO",
    "landing.showcase2Title": "A coach that knows the context",
    "landing.showcase2Body":
      "A conversation like a personal trainer: it answers how you are feeling and adjusts the workout to your plan.",
    "landing.showcase3Title": "Camera and technique recognition",
    "landing.showcase3Body":
      "The AI camera guides your squat and your lunge angle by angle, to protect your spine and your knees.",
    "landing.showcase3Alt": "The muscle diagram of the squat exercise",
    "landing.showcase4Title": "A schedule that adapts in real time",
    "landing.showcase4Body":
      "It spots a clash in your calendar and moves the session on its own, so the streak never breaks.",
    "landing.showcaseMacroCalories": "Calories",
    "landing.showcaseMacroProtein": "Protein",
    "landing.showcaseMacroCarbs": "Carbs",
    "landing.showcaseMacroFat": "Fat",

    /* The download banner. */
    "landing.downloadEyebrow": "Get started",
    "landing.downloadHeading": "Ready to change your body today?",
    "landing.downloadBody":
      "Start with a personal plan, a meal plan and an AI coach — all in one account.",
    "landing.downloadCta": "Create your free account",
    "landing.downloadNote":
      "The AIVO app for iOS and Android is being released. You can use AIVO on the web right now.",
  },
} as const;
