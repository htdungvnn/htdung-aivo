import { Icon } from "./icon";

const NAV_LINKS = [
  { label: "Tổng quan", href: "#overview" },
  { label: "Tính năng", href: "#features" },
  { label: "Cách hoạt động", href: "#how-it-works" },
  { label: "AI Coach", href: "#ai-coach" },
  { label: "Câu hỏi thường gặp", href: "#faq" },
];

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 w-full border-b border-outline/60 bg-surface/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-gutter px-margin">
        <a
          href="#overview"
          className="flex items-center"
          aria-label="AIVO Health Intelligence"
        >
          <img
            alt="AIVO Health Intelligence"
            className="h-9 w-auto object-contain"
            src="/images/aivo-logo.svg"
            width={280}
            height={80}
          />
        </a>

        <nav className="hidden items-center gap-space-lg lg:flex">
          {NAV_LINKS.map((link, index) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={index === 0 ? "page" : undefined}
              className={
                index === 0
                  ? "rounded-lg bg-primary-container px-space-md py-space-sm font-headline-sm text-on-primary-container transition-colors"
                  : "px-space-md py-space-sm text-body-sm text-on-surface-variant transition-colors hover:text-on-surface"
              }
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-space-md">
          <a
            href="#download"
            className="rounded-lg bg-accent-strong px-space-lg py-space-sm text-body-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Bắt đầu
          </a>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-outline/60 bg-surface-container-lowest py-space-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-space-xl px-margin">
        <div className="grid grid-cols-1 gap-gutter md:grid-cols-4">
          <div className="flex flex-col gap-space-sm md:col-span-1">
            <a
              href="#overview"
              className="flex items-center"
              aria-label="AIVO Health Intelligence"
            >
              <img
                alt="AIVO Health Intelligence"
                className="h-7 w-auto object-contain"
                src="/images/aivo-logo.svg"
                width={280}
                height={80}
              />
            </a>
            <p className="text-caption text-on-surface-variant">
              Trí tuệ dự báo sức khỏe và theo dõi sinh trắc học liên tục cho lối
              sống khỏe mạnh mỗi ngày.
            </p>
          </div>

          <div className="flex flex-col gap-space-xs">
            <span className="text-body-sm font-bold text-primary">
              Sản phẩm
            </span>
            <a
              className="text-caption text-on-surface-variant hover:text-on-surface"
              href="#features"
            >
              Tính năng
            </a>
            <a
              className="text-caption text-on-surface-variant hover:text-on-surface"
              href="#how-it-works"
            >
              Đồng bộ sinh trắc học
            </a>
            <a
              className="text-caption text-on-surface-variant hover:text-on-surface"
              href="#ai-coach"
            >
              AI Coach
            </a>
          </div>

          <div className="flex flex-col gap-space-xs">
            <span className="text-body-sm font-bold text-primary">Công ty</span>
            <a
              className="text-caption text-on-surface-variant hover:text-on-surface"
              href="#overview"
            >
              Về AIVO
            </a>
            <a
              className="text-caption text-on-surface-variant hover:text-on-surface"
              href="#faq"
            >
              Trợ giúp &amp; Hỗ trợ
            </a>
            <a
              className="text-caption text-on-surface-variant hover:text-on-surface"
              href="#security"
            >
              Kiến trúc quyền riêng tư
            </a>
          </div>

          <div className="flex flex-col gap-space-sm">
            <span className="text-body-sm font-bold text-primary">Bắt đầu</span>
            <p className="text-caption text-on-surface-variant">
              Đồng bộ thiết bị đeo và mở khóa chẩn đoán sinh lý thời gian thực
              ngay hôm nay.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-space-sm pt-space-lg sm:flex-row">
          <p className="text-caption text-on-surface-variant">
            © 2025 AIVO Health Intelligence Inc. Bảo lưu mọi quyền.
          </p>
          <div className="flex items-center gap-space-lg">
            <a
              className="text-caption text-on-surface-variant hover:text-on-surface"
              href="#security"
            >
              Quyền riêng tư
            </a>
            <a
              className="text-caption text-on-surface-variant hover:text-on-surface"
              href="#security"
            >
              Điều khoản dịch vụ
            </a>
            <a
              className="text-caption text-on-surface-variant hover:text-on-surface"
              href="#security"
            >
              Bảo mật
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
