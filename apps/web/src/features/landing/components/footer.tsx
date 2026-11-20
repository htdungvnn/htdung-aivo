"use client";

import Link from "next/link";

import { Logo } from "./logo";
import { Container } from "./section";
import { LEGAL_LINKS } from "@/src/features/legal/legal-links";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The footer.
 *
 * Every link points at a page or an anchor that exists. There are no
 * placeholder links to pages that were never built.
 */
export function Footer({
  anchorBase = "",
}: {
  /**
   * The page the section anchors belong to. The landing page links to its
   * own sections; another page links to the sections of the home page.
   */
  anchorBase?: string;
}) {
  const { t } = useLocale();

  const productLinks = [
    { href: `${anchorBase}#how-it-works`, label: t("nav.howItWorks") },
    { href: `${anchorBase}#ai-coach`, label: t("nav.aiCoach") },
    { href: `${anchorBase}#features`, label: t("nav.features") },
    { href: `${anchorBase}#pricing`, label: t("nav.pricing") },
    { href: `${anchorBase}#progress`, label: t("nav.progress") },
    { href: "/calo", label: t("landing.footerFoodCalories") },
  ];

  return (
    <footer className="border-t border-line bg-canvas py-14">
      <Container>
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between">
          <div className="max-w-[30ch]">
            <Link
              className="flex items-center gap-2.5 text-[1.0625rem] font-extrabold tracking-[-0.02em] text-brand"
              href="/"
            >
              <Logo />
              AIVO
            </Link>
            <p className="mt-4 text-[0.9375rem] leading-[1.7] text-muted">
              {t("landing.footerYourAiWellnessCompanion")}
            </p>
          </div>

          <nav
            aria-label={t("a11y.footerNavigation")}
            className="grid grid-cols-2 gap-10 sm:grid-cols-3 sm:gap-16"
          >
            <div>
              <p className="text-[0.6875rem] font-semibold tracking-[0.18em] text-muted uppercase">
                {t("landing.footerProduct")}
              </p>
              <ul className="mt-4 space-y-3">
                {productLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      className="text-[0.9375rem] text-ink transition-colors hover:text-brand"
                      href={link.href}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-[0.6875rem] font-semibold tracking-[0.18em] text-muted uppercase">
                {t("landing.footerGetStarted")}
              </p>
              <ul className="mt-4 space-y-3">
                <li>
                  <Link
                    className="text-[0.9375rem] font-medium text-brand transition-colors hover:opacity-70"
                    href="/login"
                  >
                    {t("nav.startFree")}
                  </Link>
                </li>
                <li>
                  <Link
                    className="text-[0.9375rem] text-ink transition-colors hover:text-brand"
                    href="/login"
                  >
                    {t("nav.signIn")}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[0.6875rem] font-semibold tracking-[0.18em] text-muted uppercase">
                {t("legal.footerHeading")}
              </p>
              <ul className="mt-4 space-y-3">
                {LEGAL_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      className="text-[0.9375rem] text-ink transition-colors hover:text-brand"
                      href={link.href}
                    >
                      {t(link.labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.8125rem] text-muted">
            &copy; {new Date().getFullYear()} AIVO
          </p>
          <p className="text-[0.8125rem] text-muted">
            {t("landing.madeInVietnam")}
          </p>
        </div>
      </Container>
    </footer>
  );
}
