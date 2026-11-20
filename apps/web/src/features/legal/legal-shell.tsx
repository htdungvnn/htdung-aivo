import Link from "next/link";
import type { ReactNode } from "react";

import { DEFAULT_LOCALE, t } from "@aivo/i18n";

import { Footer } from "@/src/features/landing/components/footer";
import { Logo } from "@/src/features/landing/components/logo";
import { Container } from "@/src/features/landing/components/section";

/**
 * The frame of the public legal pages: the header of the public pages and the
 * footer of the landing page. The pages are rendered on the server, so they
 * speak the default language.
 */
export function LegalShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-canvas">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Link
            className="flex items-center gap-2.5 text-[1.0625rem] font-extrabold tracking-[-0.02em] text-brand"
            href="/"
          >
            <Logo />
            AIVO
          </Link>

          <Link
            className="inline-flex min-h-11 items-center rounded-full bg-brand-surface px-5 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-brand-hover"
            href="/login"
          >
            {t(DEFAULT_LOCALE, "nav.startFree")}
          </Link>
        </Container>
      </header>

      <main className="bg-canvas py-10 sm:py-14" id="main">
        <Container className="max-w-[760px]">{children}</Container>
      </main>

      <Footer anchorBase="/" />
    </>
  );
}
