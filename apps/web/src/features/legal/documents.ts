/**
 * The legal documents of AIVO.
 *
 * A legal text is a document, not interface copy, so it is written in
 * Vietnamese only and lives here as typed static data. The labels around it
 * (version, dates, headings of the index) go through `@aivo/i18n`.
 *
 * DRAFT: the owner reviews every document before the paid launch.
 */

export type LegalSlug =
  | "terms"
  | "privacy"
  | "subscription"
  | "refund"
  | "ai-disclaimer";

export type LegalSection = {
  heading: string;
  paragraphs: string[];
};

export type LegalDocument = {
  slug: LegalSlug;
  title: string;
  version: string;
  effectiveAt: string;
  lastUpdatedAt: string;
  summary: string;
  sections: LegalSection[];
};

/** The version shared by the five documents of this release. */
export const LEGAL_VERSION = "2026.11";
export const LEGAL_EFFECTIVE_AT = "2026-11-20";
export const LEGAL_LAST_UPDATED_AT = "2026-11-20";

/** The operator of AIVO. An individual, not yet a company. */
export const LEGAL_OPERATOR = {
  name: "Hoàng Tiến Dũng",
  kind: "cá nhân",
  phone: "0379168865",
  email: "htdung.vnn@gmail.com",
  website: "https://web.aivo.website",
} as const;

/** The public path of the legal pages. */
export const LEGAL_PATH = "/legal";

export function legalPath(slug: LegalSlug): string {
  return `${LEGAL_PATH}/${slug}`;
}

const operatorSection: LegalSection = {
  heading: "Đơn vị vận hành và liên hệ",
  paragraphs: [
    `AIVO được vận hành bởi ${LEGAL_OPERATOR.name} (${LEGAL_OPERATOR.kind}). Hiện chưa có pháp nhân doanh nghiệp.`,
    `Điện thoại: ${LEGAL_OPERATOR.phone}`,
    `Email: ${LEGAL_OPERATOR.email}`,
    `Website: ${LEGAL_OPERATOR.website}`,
  ],
};

const meta = {
  version: LEGAL_VERSION,
  effectiveAt: LEGAL_EFFECTIVE_AT,
  lastUpdatedAt: LEGAL_LAST_UPDATED_AT,
} as const;

const terms: LegalDocument = {
  slug: "terms",
  title: "Điều khoản dịch vụ",
  ...meta,
  summary:
    "Quy định về việc sử dụng AIVO: điều kiện sử dụng, tài khoản, nội dung của bạn và giới hạn trách nhiệm.",
  sections: [
    {
      heading: "1. Phạm vi",
      paragraphs: [
        "AIVO là nền tảng sức khỏe, dinh dưỡng và thể chất có hỗ trợ bởi AI, cung cấp trên web và ứng dụng di động. Khi tạo tài khoản hoặc sử dụng AIVO, bạn đồng ý với Điều khoản dịch vụ này.",
        "AIVO cung cấp thông tin và gợi ý chung về sức khỏe, dinh dưỡng và tập luyện. AIVO không phải là cơ sở y tế, không chẩn đoán và không điều trị bệnh.",
      ],
    },
    {
      heading: "2. Điều kiện sử dụng",
      paragraphs: [
        "Bạn phải từ đủ 16 tuổi trở lên để sử dụng AIVO.",
        "Bạn cung cấp thông tin chính xác theo khả năng của mình và tự chịu trách nhiệm về quyết định tập luyện, ăn uống của bản thân.",
      ],
    },
    {
      heading: "3. Tài khoản và đăng nhập",
      paragraphs: [
        "AIVO chỉ hỗ trợ đăng nhập bằng Google, Facebook hoặc mã OTP gửi qua email. AIVO không dùng mật khẩu.",
        "Bạn chịu trách nhiệm bảo mật hộp thư và tài khoản Google, Facebook mà bạn dùng để đăng nhập. Hãy báo cho chúng tôi ngay khi nghi ngờ tài khoản bị truy cập trái phép.",
      ],
    },
    {
      heading: "4. Gói dịch vụ",
      paragraphs: [
        "AIVO có ba gói: FREE, PLUS và PRO. Quyền lợi của từng gói được hiển thị trên trang bảng giá. Điều kiện thanh toán nằm trong Điều khoản gói dịch vụ và Chính sách hoàn tiền.",
      ],
    },
    {
      heading: "5. Nội dung của bạn",
      paragraphs: [
        "Bạn giữ quyền đối với dữ liệu bạn nhập vào AIVO, gồm số đo cơ thể, bữa ăn, ảnh món ăn, buổi tập và hội thoại với huấn luyện viên AI.",
        "Bạn cho phép AIVO xử lý dữ liệu đó để cung cấp dịch vụ cho chính bạn, theo Chính sách quyền riêng tư.",
      ],
    },
    {
      heading: "6. Hành vi không được phép",
      paragraphs: [
        "Bạn không được lạm dụng dịch vụ, tấn công hoặc cố truy cập trái phép hệ thống, sao chép hàng loạt dữ liệu, hoặc dùng AIVO cho mục đích vi phạm pháp luật.",
        "AIVO có thể tạm khóa hoặc chấm dứt tài khoản vi phạm điều khoản này.",
      ],
    },
    {
      heading: "7. Giới hạn trách nhiệm",
      paragraphs: [
        "Thông tin trong AIVO chỉ mang tính tham khảo. Bạn nên hỏi ý kiến người có chuyên môn y tế trước khi thay đổi mạnh chế độ ăn hoặc tập luyện, nhất là khi bạn có bệnh lý, đang mang thai hoặc đang dùng thuốc.",
        "Trong phạm vi pháp luật cho phép, AIVO không chịu trách nhiệm cho thiệt hại phát sinh từ việc bạn tự áp dụng thông tin trong ứng dụng mà không có tư vấn chuyên môn phù hợp.",
      ],
    },
    {
      heading: "8. Thay đổi điều khoản",
      paragraphs: [
        "Chúng tôi có thể cập nhật điều khoản này. Phiên bản và ngày hiệu lực luôn được ghi ở đầu trang. Việc tiếp tục sử dụng AIVO sau ngày hiệu lực nghĩa là bạn chấp nhận phiên bản mới.",
      ],
    },
    operatorSection,
  ],
};

const privacy: LegalDocument = {
  slug: "privacy",
  title: "Chính sách quyền riêng tư",
  ...meta,
  summary:
    "AIVO thu thập dữ liệu nào, dùng để làm gì, chia sẻ với ai và bạn có những quyền gì.",
  sections: [
    {
      heading: "1. Dữ liệu chúng tôi xử lý",
      paragraphs: [
        "Dữ liệu tài khoản: email, tên và ảnh đại diện từ Google hoặc Facebook, hoặc email bạn dùng để nhận mã OTP.",
        "Câu trả lời khi làm quen: tuổi, giới tính, chiều cao, cân nặng, mục tiêu, mức độ vận động và sở thích ăn uống.",
        "Dữ liệu bạn ghi trong ứng dụng: bữa ăn, ảnh món ăn bạn gửi để quét, buổi tập, số đo cơ thể, hội thoại với huấn luyện viên AI, nhiệm vụ và chuỗi ngày.",
        "Dữ liệu gói dịch vụ và thanh toán: gói đang dùng, đơn hàng và giao dịch chuyển khoản.",
        "Dữ liệu về sức khỏe và thể chất là dữ liệu nhạy cảm. Chúng tôi chỉ dùng cho các mục đích dưới đây.",
      ],
    },
    {
      heading: "2. Mục đích sử dụng",
      paragraphs: [
        "Tạo và bảo vệ tài khoản, tính toán chỉ số và mục tiêu của bạn, theo dõi tiến độ, cá nhân hóa kế hoạch, trả lời bạn qua huấn luyện viên AI, xử lý thanh toán và hỗ trợ bạn khi cần.",
        "Mọi con số trong AIVO (calo, mục tiêu, chỉ số) được tính bằng công thức xác định, không do AI tạo ra. AI chỉ giải thích và trò chuyện.",
        "AIVO không dùng dữ liệu sức khỏe của bạn để huấn luyện mô hình AI cho mục đích khác.",
      ],
    },
    {
      heading: "3. Bên xử lý dữ liệu",
      paragraphs: [
        "Cloudflare: lưu trữ và chạy hệ thống (Workers, D1), chạy mô hình AI (Workers AI) và kiểm soát lưu lượng AI (AI Gateway).",
        "Google và Facebook: cung cấp đăng nhập khi bạn chọn các phương thức này.",
        "Cloudflare Email: gửi mã OTP qua email.",
        "SePay: nhận và đối soát thanh toán chuyển khoản ngân hàng (VietQR).",
        "Khi bạn hỏi huấn luyện viên AI, chỉ dữ liệu liên quan đến câu hỏi được gửi tới mô hình AI. Chúng tôi không bán dữ liệu cá nhân của bạn.",
      ],
    },
    {
      heading: "4. Nơi lưu trữ",
      paragraphs: [
        "Dữ liệu được xử lý trên mạng lưới toàn cầu của Cloudflare, nên có thể nằm ngoài lãnh thổ Việt Nam.",
      ],
    },
    {
      heading: "5. Thời gian lưu trữ",
      paragraphs: [
        "Chúng tôi giữ dữ liệu trong thời gian tài khoản còn hoạt động và trong thời gian cần thiết để cung cấp dịch vụ. Hồ sơ thanh toán có thể được giữ lâu hơn khi pháp luật về kế toán và thuế yêu cầu.",
      ],
    },
    {
      heading: "6. Quyền của bạn",
      paragraphs: [
        "Bạn có quyền xem và sửa dữ liệu trong ứng dụng, yêu cầu xuất bản sao dữ liệu, yêu cầu xóa tài khoản và dữ liệu, rút lại sự đồng ý và khiếu nại về việc xử lý dữ liệu.",
        `Yêu cầu xuất dữ liệu hoặc xóa tài khoản hiện được gửi qua email ${LEGAL_OPERATOR.email}. Chúng tôi xác minh danh tính bằng chính email tài khoản của bạn và xử lý trong thời gian hợp lý.`,
      ],
    },
    {
      heading: "7. Bảo mật",
      paragraphs: [
        "Dữ liệu được truyền qua HTTPS. Phiên đăng nhập có thời hạn và có thể bị thu hồi. Chúng tôi không ghi mã OTP, mã phiên hoặc nội dung hội thoại riêng tư vào nhật ký vận hành.",
        "Không có hệ thống nào an toàn tuyệt đối. Hãy báo cho chúng tôi nếu bạn phát hiện sự cố.",
      ],
    },
    {
      heading: "8. Độ tuổi",
      paragraphs: [
        "AIVO dành cho người từ đủ 16 tuổi. Nếu bạn phát hiện người dưới 16 tuổi dùng AIVO, hãy liên hệ để chúng tôi xử lý.",
      ],
    },
    {
      heading: "9. Thay đổi chính sách",
      paragraphs: [
        "Phiên bản và ngày hiệu lực được ghi ở đầu trang. Khi có thay đổi quan trọng, chúng tôi sẽ thông báo trong ứng dụng hoặc qua email.",
      ],
    },
    operatorSection,
  ],
};

const subscription: LegalDocument = {
  slug: "subscription",
  title: "Điều khoản gói dịch vụ",
  ...meta,
  summary:
    "Các gói FREE, PLUS, PRO, thời gian dùng thử, cách thanh toán và việc không tự động gia hạn.",
  sections: [
    {
      heading: "1. Các gói",
      paragraphs: [
        "AIVO có ba gói: FREE, PLUS và PRO. Quyền lợi và giá của từng gói được hiển thị trên trang bảng giá và trước khi bạn thanh toán. Văn bản này không ghi giá.",
      ],
    },
    {
      heading: "2. Dùng thử",
      paragraphs: [
        "Tài khoản mới được dùng thử gói PRO trong 7 ngày sau khi hoàn tất làm quen. Không cần thẻ và mỗi người chỉ được dùng thử một lần.",
        "Hết thời gian dùng thử, tài khoản trở về gói FREE. Dữ liệu của bạn không bị xóa.",
      ],
    },
    {
      heading: "3. Giới thiệu bạn bè",
      paragraphs: [
        "Người được mời nhận thêm 3 ngày dùng thử. Người mời nhận thêm 1 ngày sử dụng. Mỗi người mời nhận tối đa 30 phần thưởng.",
      ],
    },
    {
      heading: "4. Thanh toán",
      paragraphs: [
        "Gói trả phí được trả trước cho 1 tháng hoặc 12 tháng, bằng chuyển khoản ngân hàng (VietQR) và chỉ trên web.",
        "Thanh toán do SePay đối soát. Gói được kích hoạt sau khi hệ thống xác nhận khoản chuyển khớp với đơn hàng. Hãy chuyển đúng số tiền và nội dung được hiển thị.",
      ],
    },
    {
      heading: "5. Không tự động gia hạn",
      paragraphs: [
        "Gói trả phí không tự động gia hạn và không trừ tiền định kỳ. Khi hết hạn, tài khoản trở về gói FREE và bạn có thể mua lại nếu muốn.",
      ],
    },
    {
      heading: "6. Hết hạn và hạ gói",
      paragraphs: [
        "Khi gói hết hạn hoặc bạn chuyển về gói thấp hơn, các tính năng ngoài gói mới bị giới hạn. AIVO không xóa số đo hay dữ liệu bạn đã ghi.",
        "Các chức năng an toàn sức khỏe không bị đặt sau gói trả phí.",
      ],
    },
    {
      heading: "7. Hoàn tiền",
      paragraphs: [
        "Việc hoàn tiền theo Chính sách hoàn tiền của AIVO.",
      ],
    },
    operatorSection,
  ],
};

const refund: LegalDocument = {
  slug: "refund",
  title: "Chính sách hoàn tiền",
  ...meta,
  summary:
    "Khi nào bạn được hoàn tiền, cách gửi yêu cầu và thời gian xử lý.",
  sections: [
    {
      heading: "1. Trường hợp được hoàn tiền",
      paragraphs: [
        "Bạn gửi yêu cầu trong vòng 7 ngày kể từ ngày thanh toán và chưa sử dụng đáng kể các tính năng trả phí.",
        "Thanh toán trùng lặp hoặc thanh toán nhầm (ví dụ chuyển hai lần, chuyển sai số tiền) được hoàn lại phần chuyển thừa hoặc chuyển nhầm.",
      ],
    },
    {
      heading: "2. Trường hợp không được hoàn tiền",
      paragraphs: [
        "Yêu cầu gửi sau 7 ngày, hoặc khi bạn đã sử dụng đáng kể các tính năng trả phí, nói chung không được hoàn tiền, trừ khi thanh toán trùng lặp hoặc nhầm.",
        "Thời gian dùng thử miễn phí không phát sinh khoản hoàn tiền.",
      ],
    },
    {
      heading: "3. Cách gửi yêu cầu",
      paragraphs: [
        `Gửi email tới ${LEGAL_OPERATOR.email} từ email tài khoản của bạn, kèm lý do, thời điểm và ảnh chụp biên lai chuyển khoản.`,
      ],
    },
    {
      heading: "4. Thời gian xử lý",
      paragraphs: [
        "Yêu cầu hợp lệ được xử lý trong vòng 14 ngày, hoàn về tài khoản ngân hàng đã dùng để thanh toán.",
        "Khi hoàn tiền, gói trả phí tương ứng có thể bị thu hồi.",
      ],
    },
    operatorSection,
  ],
};

const aiDisclaimer: LegalDocument = {
  slug: "ai-disclaimer",
  title: "Tuyên bố về AI và sức khỏe",
  ...meta,
  summary:
    "AIVO cung cấp thông tin chung về sức khỏe. AIVO không phải tư vấn y tế.",
  sections: [
    {
      heading: "1. Không phải tư vấn y tế",
      paragraphs: [
        "AIVO cung cấp thông tin chung về sức khỏe, dinh dưỡng và tập luyện. AIVO không chẩn đoán bệnh và không thay thế người có chuyên môn y tế.",
        "Hãy hỏi bác sĩ hoặc chuyên gia phù hợp trước khi thay đổi mạnh chế độ ăn hoặc tập luyện, nhất là khi bạn có bệnh lý, đang mang thai hoặc đang dùng thuốc.",
      ],
    },
    {
      heading: "2. Cách AI hoạt động trong AIVO",
      paragraphs: [
        "Các câu trả lời của huấn luyện viên AI do mô hình AI tạo ra. AI có thể sai hoặc thiếu sót, vì vậy hãy tự cân nhắc.",
        "Mọi con số trong AIVO (calo, mục tiêu, chỉ số) được tính bằng công thức xác định, không do AI tạo ra. AI chỉ giải thích các con số đó.",
        "Kết quả quét ảnh món ăn là ước tính. Bạn nên kiểm tra và chỉnh lại khi cần.",
      ],
    },
    {
      heading: "3. Tình huống khẩn cấp",
      paragraphs: [
        "Nếu bạn có triệu chứng nguy hiểm hoặc gặp sự cố khi tập luyện, hãy dừng lại và gọi 115 hoặc đến cơ sở y tế gần nhất. Đừng chờ phản hồi của AI.",
      ],
    },
    {
      heading: "4. Dữ liệu gửi tới AI",
      paragraphs: [
        "Khi bạn hỏi huấn luyện viên AI, dữ liệu liên quan đến câu hỏi được gửi tới mô hình AI chạy trên Cloudflare. Chi tiết nằm trong Chính sách quyền riêng tư.",
      ],
    },
    operatorSection,
  ],
};

/** The five documents, in the order of the index. */
export const LEGAL_DOCUMENTS: readonly LegalDocument[] = [
  terms,
  privacy,
  subscription,
  refund,
  aiDisclaimer,
];

export function findLegalDocument(slug: string): LegalDocument | undefined {
  return LEGAL_DOCUMENTS.find((document) => document.slug === slug);
}
