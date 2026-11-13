import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AIVO — AI Coach for Nutrition, Fitness & Progress",
  description:
    "Build a personalized plan for nutrition, workouts and progress with an AI coach that adapts with you.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <head>
        {/*
          Marks the document as script-capable before the first paint. The
          landing page uses this to decide whether an entrance animation may
          hide content; without JavaScript the content stays visible.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: 'document.documentElement.classList.add("js");',
          }}
        />
        <link
          as="font"
          crossOrigin="anonymous"
          href="/fonts/PlusJakartaSans-latin.woff2"
          rel="preload"
          type="font/woff2"
        />
        <link
          as="font"
          crossOrigin="anonymous"
          href="/fonts/PlusJakartaSans-vietnamese.woff2"
          rel="preload"
          type="font/woff2"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
