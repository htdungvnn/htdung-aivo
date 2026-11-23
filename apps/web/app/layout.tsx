import type { Metadata } from "next";
import "./globals.css";

import { DEFAULT_LOCALE } from "@aivo/i18n";

import { LocaleProvider } from "@/src/features/settings/locale-provider";
import { ThemeScript } from "@/src/features/settings/theme-script";

/** The production origin of the web app, as configured in the Worker. */
const SITE_URL = "https://web.aivo.website";

const SITE_TITLE = "AIVO — Huấn luyện viên AI cho dinh dưỡng, tập luyện và tiến độ";
const SITE_DESCRIPTION =
  "Lập kế hoạch dinh dưỡng, tập luyện và theo dõi tiến độ cá nhân hoá cùng huấn luyện viên AI thích nghi theo bạn.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  /*
    The icons of the browser tab.

    The browser asks for the tab icon before anything else, so the icon is
    declared here as well as in the files of the app directory. The vector
    icon comes first: a browser that understands it shows the logo of the
    brand at every size, and the raster ones are the fallback of the older
    browsers.
  */
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "vi_VN",
    type: "website",
    siteName: "AIVO",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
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
