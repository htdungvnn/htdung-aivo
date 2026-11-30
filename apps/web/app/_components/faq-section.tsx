const FAQ_ITEMS = [
  {
    question: "AIVO có hoạt động offline không?",
    answer:
      "Bản theo dõi cân nặng, nước uống và lịch tập vẫn ghi nhận đầy đủ khi mất mạng và đồng bộ lại ngay khi kết nối. Các tính năng cần mô hình AI như quét món ăn và phân tích hình thức yêu cầu kết nối.",
  },
  {
    question: "Dữ liệu sức khỏe của tôi được bảo mật thế nào?",
    answer:
      "Dữ liệu cân nặng, dinh dưỡng và chỉ số cơ thể là dữ liệu nhạy cảm. AIVO mã hóa khi truyền tải, phân quyền truy cập theo vai trò và không dùng dữ liệu của bạn để huấn luyện mô hình mà không có sự đồng ý rõ ràng.",
  },
  {
    question: "Tôi cần thiết bị gì để dùng AIVO?",
    answer:
      "Chỉ cần một chiếc iPhone từ iOS 15 hoặc một máy Android từ Android 10. Camera trước là thiết bị tương thích để dùng tính năng AI Vision sửa tư thế.",
  },
  {
    question: "Gói Pro khác gì so với gói miễn phí?",
    answer:
      "Gói miễn phí cho phép quét calo 3 lượt mỗi ngày và lộ trình tập cơ bản. Gói Pro mở khóa quét món ăn không giới hạn, camera AI sửa tư thế, trò chuyện 24/7 với AI Coach, tự động dời lịch và báo cáo tiến độ.",
  },
  {
    question: "Tôi có thể huỷ gói Pro bất cứ lúc nào?",
    answer:
      "Bạn có thể huỷ trong cài đặt ứng dụng và vẫn dùng Pro đến hết chu kỳ đã thanh toán. Bản dùng thử 7 ngày không cần thẻ thanh toán nên không phát sinh chi phí.",
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      className="w-full border-b border-outline bg-surface-container-lowest py-20"
    >
      <div className="mx-auto max-w-7xl px-margin">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <span className="text-caption font-bold uppercase tracking-wider text-secondary">
            Câu hỏi thường gặp
          </span>
          <h2 className="mt-1 font-headline-lg text-headline-lg font-bold tracking-tight text-primary">
            Bạn đang thắc mắc điều gì?
          </h2>
        </div>

        <div className="mx-auto flex max-w-3xl flex-col gap-3">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.question}
              className="group rounded-xl border border-outline bg-surface px-5 py-4 transition-colors open:border-outline-variant"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-body-sm font-bold text-primary marker:content-none">
                {item.question}
                <span
                  aria-hidden="true"
                  className="shrink-0 text-on-surface-variant transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-body-sm leading-relaxed text-on-surface-variant">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
