import type { Metadata } from "next";
import "./globals.css";

import { DEFAULT_LOCALE } from "@aivo/i18n";

import { LocaleProvider } from "@/src/features/settings/locale-provider";
import { ThemeScript } from "@/src/features/settings/theme-script";

export const metadata: Metadata = {
  title: "AIVO — AI Coach for Nutrition, Fitness & Progress",
  description:
    "Build a personalized plan for nutrition, workouts and progress with an AI coach that adapts with you.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    /*
      The theme script sets the class and the color scheme of the document
      before the first paint, so the server and the client disagree about
      these two attributes on purpose. The attribute tells React that the
      difference is expected, so the console stays clean.
    */
    <html lang={DEFAULT_LOCALE} suppressHydrationWarning>
      <head>
        {/*
          Applies the theme before the first paint.

          The visitor without a stored preference gets the dark theme, which
          is the default of AIVO. Without this script the page would flash
          light before React hydrates.
        */}
        <ThemeScript />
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
      <body>
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
