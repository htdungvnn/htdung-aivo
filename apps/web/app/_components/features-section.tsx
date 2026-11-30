import { Icon } from "./icon";
import { ProgressFeature } from "./progress-feature";

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="w-full border-b border-outline bg-surface py-20"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-16 px-margin">
        <div className="mx-auto flex max-w-2xl flex-col gap-3 text-center">
          <span className="text-caption font-bold uppercase tracking-wider text-secondary">
            Tính năng đột phá
          </span>
          <h2 className="font-headline-lg text-headline-lg font-bold tracking-tight text-primary">
            Công nghệ phục vụ sức khỏe, đơn giản hoá từng phút trong ngày
          </h2>
        </div>

        <FoodScannerFeature />
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <VisionFeature />
          <CoachFeature />
        </div>
        <ProgressFeature />
      </div>
    </section>
  );
}

function FeatureBadge({ index, label }: { index: string; label: string }) {
  return (
    <div className="flex w-fit items-center gap-2">
      <span className="rounded bg-surface-container-high px-2.5 py-1 text-caption font-bold text-secondary">
        TÍNH NĂNG {index}
      </span>
      <span className="text-[11px] font-bold uppercase tracking-wider text-[#f97316]">
        {label}
      </span>
    </div>
  );
}

function FoodScannerFeature() {
  return (
    <div className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-outline bg-surface-container p-6 lg:grid-cols-12 lg:p-8">
      <div className="flex flex-col gap-4 lg:col-span-6">
        <FeatureBadge index="01" label="Nhận diện & phân tích món ăn tự động" />
        <h3 className="font-headline-md text-headline-md font-bold text-primary">
          Quét đĩa thức ăn trong 2 giây.
          <br />
          Tính Calo &amp; Macro tự động.
        </h3>
        <p className="text-body-md text-on-surface-variant">
          Không cần gõ từng gam rau hay cân thịt. Chỉ cần chụp một bức ảnh bữa
          ăn của bạn — dù là gỏi cuốn tôm thịt, cơm gà hay phở cuốn — mô hình AI
          phân loại thành phần và phân tích tức thì.
        </p>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="rounded-lg border border-outline bg-surface p-3">
            <span className="text-caption text-on-surface-variant">
              Nhận diện khẩu phần
            </span>
            <p className="font-title-md text-title-md font-bold text-primary">
              Sai số &lt; 5%
            </p>
          </div>
          <div className="rounded-lg border border-outline bg-surface p-3">
            <span className="text-caption text-on-surface-variant">
              Thời gian tính toán
            </span>
            <p
              className="font-title-md text-title-md font-bold"
              style={{ color: "#ea580c" }}
            >
              1.8 giây
            </p>
          </div>
        </div>
      </div>

      <div className="relative lg:col-span-6">
        <div className="relative overflow-hidden rounded-xl border border-outline bg-surface-container-lowest">
          <img
            alt="Gỏi cuốn tôm thịt Việt Nam kèm đậu phộng và chanh"
            className="h-80 w-full object-cover"
            src="/images/food-scan.jpg"
          />

          <div className="absolute left-4 top-4 rounded-lg border border-outline bg-surface/90 px-3.5 py-2 backdrop-blur-md">
            <span className="block text-[10px] font-bold uppercase text-secondary">
              Đã nhận diện
            </span>
            <span className="text-body-sm font-bold text-primary">
              Gỏi Cuốn Tôm Thịt (4 Cuốn)
            </span>
          </div>

          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-4 rounded-lg border border-outline bg-surface/95 p-3.5 backdrop-blur-md sm:left-auto">
            <div>
              <span className="text-[10px] text-on-surface-variant">
                Tổng calo
              </span>
              <p className="font-title-md text-title-md font-bold text-primary">
                340 <span className="text-caption font-normal">kcal</span>
              </p>
            </div>
            <div className="h-8 w-px bg-outline" />
            <div className="flex items-center gap-3 text-[11px]">
              <div>
                <span className="block text-on-surface-variant">Đạm</span>
                <span className="font-bold text-primary">24g</span>
              </div>
              <div>
                <span className="block text-on-surface-variant">Carb</span>
                <span className="font-bold text-primary">38g</span>
              </div>
              <div>
                <span className="block text-on-surface-variant">Béo</span>
                <span className="font-bold text-primary">8g</span>
              </div>
            </div>
          </div>

          <div className="absolute right-4 top-4 flex items-center gap-1.5 rounded border border-outline bg-surface/90 px-2.5 py-1 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f97316]" />
            <span className="text-[10px] font-semibold text-secondary">
              AI Simulation / Reference Only
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function VisionFeature() {
  return (
    <article className="flex flex-col justify-between rounded-2xl border border-outline bg-surface-container p-6 lg:p-8">
      <div>
        <FeatureBadge
          index="02"
          label="Phân tích động tác & chỉnh sửa tư thế 3D"
        />
        <h3 className="mb-2 mt-3 font-title-md text-title-md font-bold text-primary">
          AI Vision: Hướng dẫn kỹ thuật và căn góc bài tập
        </h3>
        <p className="mb-4 text-body-sm text-on-surface-variant">
          Phát hiện độ sâu của hông, độ cong của cột sống và góc mở đầu gối khi
          tập Squat, Lunge và Plank. Tránh tối đa chấn thương thường gặp.
        </p>
      </div>

      <div className="relative mt-2 overflow-hidden rounded-xl border border-outline bg-surface-container-lowest">
        <img
          alt="Sơ đồ cơ bắp được chú thích cho bài tập Squat"
          className="h-56 w-full object-cover"
          src="/images/anatomy-squat.jpg"
        />
        <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg border border-outline bg-surface/90 px-3 py-1.5 backdrop-blur-sm">
          <Icon name="check_circle" size={16} style={{ color: "#f97316" }} />
          <span className="text-[11px] font-bold text-primary">
            Góc gối 92° · Chuẩn kỹ thuật thi đấu
          </span>
        </div>
        <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full border border-outline bg-surface/90 px-2.5 py-1 backdrop-blur-sm">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#f97316]" />
          <span className="text-[10px] font-bold text-[#f97316]">
            Kích hoạt: Cơ đùi &amp; Cơ mông
          </span>
        </div>
      </div>
    </article>
  );
}

function CoachFeature() {
  return (
    <article
      id="ai-coach"
      className="flex flex-col justify-between rounded-2xl border border-outline bg-surface-container p-6 lg:p-8"
    >
      <div>
        <FeatureBadge
          index="03"
          label="AI Coach đàm thoại & thích ứng theo ngữ cảnh"
        />
        <h3 className="mb-2 mt-3 font-title-md text-title-md font-bold text-primary">
          AI Coach phản hồi theo ngữ cảnh thực tế
        </h3>
        <p className="mb-4 text-body-sm text-on-surface-variant">
          Không chỉ đưa ra thực đơn mẫu. Bạn có thể trò chuyện với AIVO bất kỳ
          lúc nào khi đói bụng đêm, mỏi cơ sau buổi tập hay muốn ăn ngoài cùng
          đồng nghiệp.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-outline bg-surface-container-lowest p-4">
        <div className="flex items-start justify-end gap-2.5">
          <div className="max-w-[85%] rounded-xl rounded-tr-none bg-surface-container-high px-3.5 py-2 text-body-sm text-primary">
            Hôm nay họp liên tục tới 8h tối mệt quá, có nên bỏ buổi tập chân
            không?
          </div>
          <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-secondary-container text-caption font-bold text-primary">
            U
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-accent-strong text-caption font-bold text-white">
            A
          </div>
          <div className="max-w-[85%] rounded-xl rounded-tl-none border border-outline bg-surface-container px-3.5 py-2 text-body-sm text-on-surface">
            <p
              className="mb-1 text-caption font-bold"
              style={{ color: "#ea580c" }}
            >
              ✓ Đã tối ưu hóa lại kế hoạch
            </p>
            Đừng bỏ cuộc! Mình đã rút ngắn buổi tập thành 15 phút giãn cơ lưng
            &amp; mobility hông để bạn xả stress và ngủ sâu hơn. Bài chân chuyển
            sang sáng thứ Bảy nhé.
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-outline pt-3 text-caption text-on-surface-variant">
          <span>Tương tác tự nhiên giọng nói &amp; văn bản</span>
          <span className="font-bold text-primary">24/7 Sẵn Sàng</span>
        </div>
      </div>
    </article>
  );
}
