import { Icon, type IconName } from "./icon";

type Difference = {
  icon: IconName;
  title: string;
  body: string;
  footer: string;
  disclaimer?: string;
};

const DIFFERENCES: Difference[] = [
  {
    icon: "ramen_dining",
    title: "Dinh dưỡng chuẩn món ăn Việt",
    body: "Ứng dụng thông thường chỉ nhận diện Salad, Burger hay Pasta. AIVO giải mã chính xác từng bát Phở bò, đĩa Cơm tấm sườn bì chả, Bún chả hay Gỏi cuốn theo công thức chế biến địa phương.",
    footer: "Đã kiểm nghiệm theo dữ liệu dinh dưỡng địa phương",
    disclaimer:
      "* Dữ liệu dinh dưỡng được ước tính bởi mô hình AI nhằm mục đích tham khảo, hỗ trợ xây dựng lối sống lành mạnh, không thay thế tư vấn y khoa.",
  },
  {
    icon: "auto_schedule",
    title: "Tự thích ứng theo lịch tăng ca",
    body: "Hôm nay phải làm thêm tới 20h? AI tự động nén bài tập 45 phút thành 20 phút cường độ phù hợp hoặc đổi sang phiên phục hồi giãn cơ nhẹ, đảm bảo bạn không bị bỏ cuộc hay quá tải.",
    footer: "Bảo toàn Streak tập luyện",
  },
  {
    icon: "videocam",
    title: "Camera AI sửa tư thế trực tiếp",
    body: 'Tập một mình tại nhà không còn nỗi lo chấn thương. AI Vision theo dõi 33 điểm khớp xương trên cơ thể, nhắc nhở tức thì bằng giọng nói: "Giữ thẳng lưng", "Mở rộng gối", "Xuống sâu hơn".',
    footer: "An toàn cột sống & khớp gối",
  },
];

export function DifferenceSection() {
  return (
    <section
      id="how-it-works"
      className="w-full border-b border-outline bg-surface-container-lowest py-20"
    >
      <div className="mx-auto max-w-7xl px-margin">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-caption font-bold uppercase tracking-wider text-secondary">
              Sự khác biệt cốt lõi
            </span>
            <h2 className="mt-1 font-headline-lg text-headline-lg font-bold tracking-tight text-primary">
              Ứng dụng thể hình quốc tế không hiểu lối sống Việt. AIVO thì có.
            </h2>
          </div>
          <p className="max-w-md text-body-md text-on-surface-variant">
            Không ép bạn ăn ức gà luộc nhạt nhẽo hay bắt bạn theo giáo án cứng
            nhắc. Chúng tôi xây dựng thuật toán dựa trên thực tế người Việt.
          </p>
        </div>

        <DataPipeline />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {DIFFERENCES.map((item) => (
            <article
              key={item.title}
              className="flex flex-col justify-between rounded-xl border border-outline bg-surface p-6 transition-colors hover:border-outline-variant"
            >
              <div className="flex flex-col gap-4">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-high"
                  style={{ color: "#ea580c" }}
                >
                  <Icon name={item.icon} size={22} />
                </div>
                <div>
                  <h3 className="mb-2 font-title-md text-title-md font-bold text-primary">
                    {item.title}
                  </h3>
                  <p className="text-body-sm text-on-surface-variant">
                    {item.body}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-1.5 border-t border-outline pt-4">
                <div className="flex items-center justify-between text-caption text-secondary">
                  <span>{item.footer}</span>
                  <Icon
                    name="check_circle"
                    size={16}
                    style={{ color: "#ea580c" }}
                  />
                </div>
                {item.disclaimer ? (
                  <p className="text-[10px] italic text-on-surface-variant/80">
                    {item.disclaimer}
                  </p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function PipelineNode({
  icon,
  caption,
  title,
  highlighted = false,
}: {
  icon: IconName;
  caption: string;
  title: string;
  highlighted?: boolean;
}) {
  return (
    <div
      className={
        highlighted
          ? "relative flex w-full items-center gap-3 rounded-xl border border-primary/40 bg-surface-container px-4 py-3 shadow-lg md:w-auto"
          : "flex w-full items-center gap-3 rounded-xl border border-outline bg-surface-container px-4 py-3 md:w-auto"
      }
    >
      <div
        className={
          highlighted
            ? "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-white shadow-md"
            : "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-surface-container-high text-primary"
        }
        style={
          highlighted
            ? {
                background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
              }
            : { color: "#f97316" }
        }
      >
        <Icon name={icon} size={20} />
      </div>
      <div>
        <span
          className="block text-[11px] font-bold uppercase tracking-wider"
          style={highlighted ? { color: "#f97316" } : { color: "#c7c6c6" }}
        >
          {caption}
        </span>
        <span className="text-body-sm font-bold text-primary">{title}</span>
      </div>
    </div>
  );
}

function PipelineConnector({
  label,
  offset,
}: {
  label: string;
  offset: string;
}) {
  return (
    <div className="hidden flex-1 items-center justify-center px-2 md:flex">
      <div className="relative flex w-full items-center justify-center">
        <div className="relative h-[2px] w-full overflow-hidden bg-outline-variant">
          <div
            className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-[#f97316] to-transparent"
            style={{ width: "60%", transform: `translateX(${offset})` }}
          />
        </div>
        <div className="absolute -top-3 flex items-center gap-1 rounded-full border border-outline bg-surface-container px-2 py-0.5 text-[10px] font-semibold text-[#f97316]">
          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#f97316]" />
          <span>{label}</span>
        </div>
      </div>
    </div>
  );
}

function DataPipeline() {
  return (
    <div className="relative mb-10 overflow-hidden rounded-2xl border border-outline bg-surface p-5 lg:p-6">
      <div className="relative z-10 flex flex-col items-center justify-between gap-4 md:flex-row">
        <PipelineNode
          icon="person_pin"
          caption="Đầu vào thực tế"
          title="Lối sống & Ẩm thực Việt"
        />
        <PipelineConnector label="Dòng dữ liệu tức thì" offset="30%" />
        <PipelineNode
          icon="neurology"
          caption="Mô hình học máy"
          title="Bộ máy Phân tích AI AIVO"
          highlighted
        />
        <PipelineConnector label="Điều phối thích ứng" offset="40%" />
        <PipelineNode
          icon="dynamic_form"
          caption="Kết quả thời gian thực"
          title="Kế hoạch cá nhân hóa thích ứng"
        />
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-outline/60 pt-3 text-[11px] text-on-surface-variant">
        <span>
          * Quy trình phân tích dữ liệu tự động theo thời gian thực khép kín bảo
          mật
        </span>
        <span className="flex items-center gap-1 font-semibold text-[#f97316]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
          Thời gian phản hồi &lt; 0.2s
        </span>
      </div>
    </div>
  );
}
