import { Icon } from "./icon";

const FREE_FEATURES = [
  { label: "Quét calo món ăn: 3 lượt / ngày", included: true },
  { label: "Kế hoạch tập cơ bản 3 buổi / tuần", included: true },
  { label: "Theo dõi cân nặng & nước uống", included: true },
  { label: "AI Vision phân tích tư thế camera", included: false },
  { label: "Trò chuyện không giới hạn với AI Coach", included: false },
];

const PRO_FEATURES = [
  "Quét món ăn không giới hạn",
  "Camera AI sửa tư thế tập trực tiếp theo thời gian thực",
  "Trò chuyện 24/7 không giới hạn cùng AI Coach",
  "Tự động dời lịch thông minh khi trùng lịch làm việc",
  "Xuất báo cáo tiến độ tuần & tháng chuẩn y khoa",
];

export function PricingSection() {
  return (
    <section className="w-full border-b border-outline bg-surface py-20">
      <div className="mx-auto max-w-7xl px-margin">
        <div className="mx-auto mb-14 max-w-xl text-center">
          <span className="text-caption font-bold uppercase tracking-wider text-secondary">
            Minh bạch &amp; tối giản
          </span>
          <h2 className="mt-1 font-headline-lg text-headline-lg font-bold tracking-tight text-primary">
            Bắt đầu miễn phí. Nâng cấp khi bạn sẵn sàng.
          </h2>
          <p className="mt-2 text-body-sm text-on-surface-variant">
            Dùng thử Pro 7 ngày miễn phí không cần thông tin thẻ thanh toán.
          </p>
        </div>

        <div className="mx-auto grid max-w-4xl grid-cols-1 items-stretch gap-8 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl border border-outline bg-surface-container p-8">
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-title-md text-title-md font-bold text-primary">
                    AIVO Miễn Phí
                  </h3>
                  <p className="text-caption text-on-surface-variant">
                    Dành cho người mới bắt đầu theo dõi sức khỏe
                  </p>
                </div>
                <span className="font-headline-md text-headline-md font-bold text-primary">
                  0đ
                </span>
              </div>

              <ul className="flex flex-col gap-3 text-body-sm text-secondary">
                {FREE_FEATURES.map((feature) => (
                  <li
                    key={feature.label}
                    className={
                      feature.included
                        ? "flex items-center gap-2"
                        : "flex items-center gap-2 text-on-surface-variant opacity-60"
                    }
                  >
                    <Icon
                      name={feature.included ? "check" : "close"}
                      size={18}
                      style={
                        feature.included ? { color: "#22C55E" } : undefined
                      }
                    />
                    {feature.label}
                  </li>
                ))}
              </ul>
            </div>

            <a
              className="mt-8 w-full rounded-lg border border-outline bg-surface-container-high py-3 text-center text-body-sm font-semibold text-primary transition-colors hover:bg-surface-container-highest"
              href="#download"
            >
              Tải và Bắt Đầu Miễn Phí
            </a>
          </div>

          <div
            className="relative flex flex-col justify-between rounded-2xl border-2 bg-surface-container p-8 shadow-xl"
            style={{ borderColor: "#ea580c" }}
          >
            <span
              className="absolute -top-3 right-6 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-md"
              style={{
                background:
                  "linear-gradient(135deg, rgb(249,115,22) 0%, rgb(234,88,12) 100%)",
              }}
            >
              Được chọn nhiều nhất
            </span>

            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-title-md text-title-md font-bold text-primary">
                    AIVO Pro
                  </h3>
                  <p className="text-caption text-on-surface-variant">
                    Toàn bộ sức mạnh trí tuệ nhân tạo thể hình
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className="font-headline-md text-headline-md font-bold"
                    style={{ color: "#ea580c" }}
                  >
                    79.000đ
                  </span>
                  <span className="block text-caption text-on-surface-variant">
                    / tháng
                  </span>
                </div>
              </div>

              <ul className="flex flex-col gap-3 text-body-sm text-secondary">
                {PRO_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-center gap-2">
                    <Icon
                      name="check_circle"
                      size={18}
                      style={{ color: "#ea580c" }}
                    />
                    <strong>{feature}</strong>
                  </li>
                ))}
              </ul>
            </div>

            <a
              className="mt-8 w-full rounded-lg py-3.5 text-center text-body-sm font-bold text-white shadow-lg transition-all hover:opacity-95"
              href="#download"
              style={{
                background:
                  "linear-gradient(135deg, rgb(249,115,22) 0%, rgb(234,88,12) 100%)",
              }}
            >
              Dùng Thử Pro 7 Ngày Miễn Phí
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
