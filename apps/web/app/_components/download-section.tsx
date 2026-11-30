import { Icon } from "./icon";

export function DownloadSection() {
  return (
    <section id="download" className="w-full bg-surface-container-lowest py-20">
      <div className="mx-auto max-w-7xl px-margin">
        <div className="relative flex flex-col items-center justify-between gap-10 overflow-hidden rounded-3xl border border-outline bg-surface p-8 lg:flex-row lg:p-14">
          <div className="flex max-w-xl flex-col gap-5 text-center lg:text-left">
            <div
              className="inline-flex items-center justify-center gap-2 text-caption font-bold lg:justify-start"
              style={{ color: "#ea580c" }}
            >
              <Icon name="verified" size={18} />
              MÃI HÓA DỮ LIỆU &amp; PHÂN QUYỀN TRUY CẬP THEO VAI TRÒ
            </div>

            <h2 className="font-headline-lg text-headline-lg font-bold tracking-tight text-primary">
              Sẵn sàng thay đổi vóc dáng ngay hôm nay?
            </h2>
            <p className="text-body-md text-on-surface-variant">
              Tải ngay ứng dụng AIVO trên iOS hoặc Android để bắt đầu hành trình
              dinh dưỡng và tập luyện thích ứng thông minh nhất Việt Nam.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2 lg:justify-start">
              <a
                className="inline-flex items-center gap-3 rounded-lg px-6 py-3.5 text-white shadow-lg transition-opacity hover:opacity-90"
                href="#download"
                style={{
                  background:
                    "linear-gradient(135deg, rgb(249,115,22) 0%, rgb(234,88,12) 100%)",
                }}
              >
                <Icon name="phone_iphone" size={24} />
                <div className="flex flex-col text-left">
                  <span className="text-[10px] font-bold uppercase leading-none tracking-wider text-white/80">
                    Tải về trên
                  </span>
                  <span className="text-body-sm font-bold leading-tight">
                    App Store
                  </span>
                </div>
              </a>

              <a
                className="inline-flex items-center gap-3 rounded-lg border border-outline bg-surface-container-high px-6 py-3.5 text-primary transition-colors hover:bg-surface-container-highest"
                href="#download"
              >
                <Icon name="android" size={24} />
                <div className="flex flex-col text-left">
                  <span className="text-[10px] font-bold uppercase leading-none tracking-wider text-on-surface-variant">
                    Tải về trên
                  </span>
                  <span className="text-body-sm font-bold leading-tight">
                    Google Play
                  </span>
                </div>
              </a>
            </div>

            <div className="flex items-center justify-center gap-4 pt-2 text-[11px] text-on-surface-variant lg:justify-start">
              <span>Dung lượng nhẹ: 42 MB</span>
              <span>•</span>
              <span>Tương thích iOS 15+ &amp; Android 10+</span>
            </div>
          </div>

          <div className="flex flex-shrink-0 flex-col items-center gap-3 rounded-2xl border border-outline bg-surface-container-lowest p-6 text-center shadow-lg">
            <div className="flex h-36 w-36 items-center justify-center rounded-xl border border-outline bg-surface p-2">
              <QrPlaceholder />
            </div>
            <div>
              <p className="text-body-sm font-bold text-primary">
                Quét để tải nhanh
              </p>
              <p className="text-caption text-on-surface-variant">
                Mở camera điện thoại quét mã
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Decorative QR placeholder matching the AIVO mark geometry.
 * Replace with a generated QR image pointing at the store URL before release.
 */
function QrPlaceholder() {
  return (
    <svg
      className="h-full w-full text-primary"
      fill="currentColor"
      viewBox="0 0 100 100"
    >
      <rect
        fill="none"
        height="28"
        rx="4"
        stroke="currentColor"
        strokeWidth="4"
        width="28"
        x="5"
        y="5"
      />
      <rect fill="currentColor" height="14" width="14" x="12" y="12" />
      <rect
        fill="none"
        height="28"
        rx="4"
        stroke="currentColor"
        strokeWidth="4"
        width="28"
        x="67"
        y="5"
      />
      <rect fill="currentColor" height="14" width="14" x="74" y="12" />
      <rect
        fill="none"
        height="28"
        rx="4"
        stroke="currentColor"
        strokeWidth="4"
        width="28"
        x="5"
        y="67"
      />
      <rect fill="currentColor" height="14" width="14" x="12" y="74" />
      <rect fill="currentColor" height="8" width="8" x="42" y="10" />
      <rect fill="currentColor" height="18" width="8" x="42" y="24" />
      <rect fill="currentColor" height="8" width="18" x="15" y="42" />
      <rect fill="currentColor" height="8" width="16" x="42" y="50" />
      <rect fill="currentColor" height="20" width="10" x="65" y="42" />
      <rect fill="currentColor" height="18" width="18" x="45" y="70" />
      <rect fill="currentColor" height="16" width="16" x="72" y="72" />
    </svg>
  );
}
