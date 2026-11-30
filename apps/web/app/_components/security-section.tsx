import { Icon, type IconName } from "./icon";

const SECURITY_ITEMS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: "verified_user",
    title: "Mã hóa đầu cuối",
    body: "Dữ liệu sức khỏe được mã hóa khi lưu trữ và khi truyền tải giữa ứng dụng và máy chủ.",
  },
  {
    icon: "neurology",
    title: "Phân quyền theo vai trò",
    body: "Mỗi API đều kiểm tra quyền truy cập độc lập với việc xác thực người dùng.",
  },
  {
    icon: "info",
    title: "Kiểm soát dữ liệu",
    body: "Bạn có thể xuất hoặc xóa toàn bộ dữ liệu của mình bất cứ lúc nào trong cài đặt ứng dụng.",
  },
];

export function SecuritySection() {
  return (
    <section
      id="security"
      className="w-full border-b border-outline bg-surface py-16"
    >
      <div className="mx-auto max-w-7xl px-margin">
        <div className="mb-10 max-w-2xl">
          <span className="text-caption font-bold uppercase tracking-wider text-secondary">
            Kiến trúc quyền riêng tư
          </span>
          <h2 className="mt-1 font-headline-md text-headline-md font-bold tracking-tight text-primary">
            Dữ liệu sức khỏe là dữ liệu nhạy cảm. Chúng tôi xử lý nó như vậy.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {SECURITY_ITEMS.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-outline bg-surface-container p-6"
            >
              <div
                className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-high"
                style={{ color: "#f97316" }}
              >
                <Icon name={item.icon} size={22} />
              </div>
              <h3 className="mb-2 font-title-md text-title-md font-bold text-primary">
                {item.title}
              </h3>
              <p className="text-body-sm text-on-surface-variant">
                {item.body}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-8 max-w-3xl text-[11px] leading-relaxed text-on-surface-variant">
          <strong className="text-primary">Lưu ý:</strong> AIVO là công cụ hỗ
          trợ lối sống lành mạnh. Mọi ước tính dinh dưỡng, calo và gợi ý bài tập
          do trí tuệ nhân tạo tạo ra chỉ mang tính tham khảo và không thay thế
          chẩn đoán hay phác đồ y khoa từ bác sĩ hoặc chuyên gia dinh dưỡng. Hãy
          trao đổi với chuyên gia khi có vấn đề về sức khỏe.
        </p>
      </div>
    </section>
  );
}
