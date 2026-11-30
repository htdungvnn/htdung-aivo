import { Icon } from "./icon";

export function HeroSection() {
  return (
    <section
      id="overview"
      className="relative w-full overflow-hidden border-b border-outline bg-surface-container-lowest py-16 lg:py-24"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(14,14,14,0.94) 0%, rgba(14,14,14,0.82) 45%, rgba(14,14,14,0.65) 100%), linear-gradient(to top, rgb(14,14,14) 0%, rgba(14,14,14,0.3) 50%, rgba(14,14,14,0.8) 100%), url("/images/hero-gym.jpg")',
          backgroundSize: "cover",
          backgroundPosition: "center center",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -top-24 -right-20 h-[550px] w-[550px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(249,115,22,0.28) 0%, rgba(234,88,12,0.12) 45%, transparent 70%)",
            filter: "blur(60px)",
          }}
        />
        <div
          className="absolute top-10 -left-28 h-[500px] w-[500px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(249,115,22,0.20) 0%, rgba(234,88,12,0.08) 50%, transparent 75%)",
            filter: "blur(70px)",
          }}
        />
        <div
          className="absolute -bottom-24 right-1/4 h-[420px] w-[420px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(249,115,22,0.16) 0%, rgba(234,88,12,0.06) 55%, transparent 75%)",
            filter: "blur(65px)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-margin">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-outline bg-surface-container px-3 py-1">
              <span className="h-2 w-2 rounded-full bg-accent-strong" />
              <span className="text-caption text-secondary">
                AIVO 2.4 đã sẵn sàng · Hỗ trợ tiếng Việt 100%
              </span>
            </div>

            <h1 className="font-headline-lg text-headline-lg font-bold tracking-tight text-primary lg:text-[42px] lg:leading-[50px]">
              Sức khỏe &amp; Vóc dáng tối ưu.
              <br className="hidden sm:inline" />
              Được điều chỉnh riêng cho bạn mỗi ngày.
            </h1>

            <p className="max-w-xl text-body-md text-on-surface-variant">
              Trợ lý AI phân tích dinh dưỡng chuẩn xác cho ẩm thực Việt, sửa
              dáng bài tập qua camera thời gian thực và tự động tái cấu trúc
              lịch trình khi bạn bận rộn.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <StoreButton
                href="#download"
                icon="phone_iphone"
                label="App Store"
                variant="accent"
              />
              <StoreButton
                href="#download"
                icon="android"
                label="Google Play"
                variant="surface"
              />

              <div className="hidden items-center gap-3 rounded-lg border border-outline bg-surface-container px-4 py-2.5 sm:flex">
                <Icon name="qr_code_2" size={22} style={{ color: "#f97316" }} />
                <div className="flex flex-col">
                  <span className="text-caption font-semibold text-primary">
                    Quét mã QR
                  </span>
                  <span className="text-[10px] text-on-surface-variant">
                    Tải ngay trong 10 giây
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 border-t border-outline pt-4">
              <div className="flex items-center gap-1.5">
                <div className="flex" style={{ color: "#f97316" }}>
                  {[0, 1, 2, 3, 4].map((index) => (
                    <Icon key={index} name="star" size={18} filled />
                  ))}
                </div>
                <span className="text-body-sm font-bold text-primary">
                  4.9 / 5
                </span>
                <span className="text-caption text-on-surface-variant">
                  (12.400+ đánh giá xác thực)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Icon
                  name="verified_user"
                  size={18}
                  style={{ color: "#f97316" }}
                />
                <span className="text-caption text-secondary">
                  Dùng thử Pro 7 ngày · Không cần thẻ
                </span>
              </div>
            </div>
          </div>

          <div className="relative flex justify-center lg:col-span-5">
            <PhonePreview />
          </div>
        </div>
      </div>
    </section>
  );
}

type StoreButtonProps = {
  href: string;
  icon: "phone_iphone" | "android";
  label: string;
  variant: "accent" | "surface";
};

function StoreButton({ href, icon, label, variant }: StoreButtonProps) {
  const isAccent = variant === "accent";

  return (
    <a
      href={href}
      className={
        isAccent
          ? "inline-flex items-center gap-3 rounded-lg px-5 py-3 text-white shadow-lg transition-opacity hover:opacity-90"
          : "inline-flex items-center gap-3 rounded-lg border border-outline bg-surface-container-high px-5 py-3 text-primary transition-colors hover:bg-surface-container-highest"
      }
      style={
        isAccent
          ? {
              background:
                "linear-gradient(135deg, rgb(249,115,22) 0%, rgb(234,88,12) 100%)",
            }
          : undefined
      }
    >
      <Icon
        name={icon}
        size={24}
        style={isAccent ? { color: "#fff" } : undefined}
      />
      <div className="flex flex-col text-left">
        <span
          className="text-[10px] font-bold uppercase leading-none tracking-wider"
          style={{ color: isAccent ? "rgba(255,255,255,0.8)" : undefined }}
        >
          Tải trên
        </span>
        <span className="text-body-sm font-bold leading-tight">{label}</span>
      </div>
    </a>
  );
}

function PhonePreview() {
  return (
    <div className="relative flex w-full max-w-[500px] flex-col gap-4 rounded-3xl border border-outline bg-surface-container-lowest/85 p-5 shadow-2xl backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5 rounded-full border border-outline bg-surface-container/90 px-3 py-1.5 backdrop-blur-md">
          <Icon
            name="local_fire_department"
            size={16}
            style={{ color: "#f97316" }}
          />
          <span className="text-[11px] font-bold text-primary">
            Streak: 18 ngày
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-outline bg-surface-container/90 px-3 py-1.5 backdrop-blur-md">
          <span className="h-2 w-2 animate-pulse rounded-full bg-accent-strong" />
          <span className="text-[11px] font-semibold text-primary">
            Camera AI: Live 60 FPS
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-outline bg-surface/90 p-3.5 shadow-xl backdrop-blur-md">
        <div className="mb-2 flex items-center justify-between border-b border-outline pb-2">
          <div className="flex items-center gap-2">
            <Icon name="vital_signs" size={18} style={{ color: "#ea580c" }} />
            <span className="text-[12px] font-bold text-primary">
              Phân tích cơ học: Deep Squat
            </span>
          </div>
          <span
            className="rounded px-2 py-0.5 text-[10px] font-bold"
            style={{ backgroundColor: "rgba(234,88,12,0.2)", color: "#ea580c" }}
          >
            Độ chính xác 98.4%
          </span>
        </div>

        <div className="relative h-36 overflow-hidden rounded-xl border border-outline bg-surface-container-lowest">
          <img
            alt="Phân tích cơ bắp cho bài tập Squat"
            className="h-full w-full object-cover"
            src="/images/anatomy-squat.jpg"
          />
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded border border-outline bg-surface/90 px-2.5 py-1 backdrop-blur-sm">
            <Icon name="check_circle" size={14} style={{ color: "#ea580c" }} />
            <span className="text-[10px] font-bold text-primary">
              Góc gối 92° · Chuẩn kỹ thuật thi đấu
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-2xl border border-outline bg-surface-container/95 p-3.5 shadow-xl backdrop-blur-md">
        <div className="flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <div className="flex h-5 w-5 items-center justify-center rounded-md bg-accent-strong text-[10px] font-bold text-white">
              AI
            </div>
            <span className="font-bold text-primary">
              AIVO Coach (Thích ứng thời gian thực)
            </span>
          </div>
          <span
            className="text-caption font-semibold"
            style={{ color: "#ea580c" }}
          >
            Đã tối ưu giáo án
          </span>
        </div>
        <p className="rounded-lg border border-outline bg-surface-container-lowest p-2.5 text-[11px] leading-relaxed text-on-surface-variant">
          &ldquo;Hôm nay bạn tăng ca tới 20h: AI đã nén buổi tập 45 phút thành
          15 phút Mobility &amp; giãn cơ lưng để xả stress, duy trì phục hồi mà
          không đứt gãy Streak 18 ngày.&rdquo;
        </p>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-outline bg-surface/90 px-3.5 py-2.5 text-[11px] backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="text-on-surface-variant">Nạp hôm nay:</span>
          <span className="font-bold text-primary">1.340 / 1.850 kcal</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-on-surface-variant">
            Đạm: <strong className="text-primary">108g</strong>
          </span>
          <span className="text-on-surface-variant">
            Carb: <strong className="text-primary">145g</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
