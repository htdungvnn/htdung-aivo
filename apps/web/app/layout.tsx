import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AIVO - Sức khỏe & Vóc dáng tối ưu, điều chỉnh riêng cho bạn",
  description:
    "Trợ lý AI phân tích dinh dưỡng chuẩn xác cho ẩm thực Việt, sửa dáng bài tập qua camera thời gian thực và tự động tái cấu trúc lịch trình khi bạn bận rộn.",
  icons: {
    icon: [{ url: "/images/aivo-icon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
