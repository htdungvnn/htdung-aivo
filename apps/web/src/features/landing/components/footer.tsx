"use client";

import Link from "next/link";

import { LandingLogo } from "./logo";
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
    { href: `${anchorBase}#progress`, label: t("nav.progress") },
    { href: `${anchorBase}#vietnam-food`, label: t("nav.vietnamFood") },
    { href: `${anchorBase}#pricing`, label: t("nav.pricing") },
    { href: "/calo", label: t("landing.footerFoodCalories") },
  ];

  return (
    <footer className="bg-forest-950 py-16 text-xs text-slate-400">
      <Container>
        <div className="mb-12 grid grid-cols-2 gap-8 md:grid-cols-5">
          <div className="col-span-2 space-y-3">
            <Link className="flex items-center gap-3" href="/">
              <LandingLogo />
              <span className="flex flex-col leading-none">
                <span className="text-[1.35rem] font-extrabold tracking-[-0.02em] text-white">
                  AIVO
                </span>
                <span className="mt-1 text-[0.5rem] font-semibold tracking-[0.22em] text-mint-400/90 uppercase">
                  Health Intelligence
                </span>
              </span>
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              {t("landing.footerYourAiWellnessCompanion")}
            </p>
            <div className="pt-2 text-[0.6875rem] text-slate-500">
              © {new Date().getFullYear()} AIVO ·{" "}
              {t("landing.madeInVietnam")}
            </div>
          </div>

          <nav
            aria-label={t("a11y.footerNavigation")}
            className="col-span-2 md:col-span-3"
          >
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
              <div>
                <p className="mb-3 text-xs font-bold tracking-wider text-white uppercase">
                  {t("landing.footerProduct")}
                </p>
                <ul className="space-y-2">
                  {productLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        className="transition-colors hover:text-mint-400"
                        href={link.href}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="mb-3 text-xs font-bold tracking-wider text-white uppercase">
                  {t("landing.footerGetStarted")}
                </p>
                <ul className="space-y-2">
                  <li>
                    <Link
                      className="font-medium text-mint-400 transition-colors hover:opacity-70"
                      href="/login"
                    >
                      {t("nav.startFree")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="transition-colors hover:text-mint-400"
                      href="/login"
                    >
                      {t("nav.openApp")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="transition-colors hover:text-mint-400"
                      href="/login"
                    >
                      {t("nav.signIn")}
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="mb-3 text-xs font-bold tracking-wider text-white uppercase">
                  {t("legal.footerHeading")}
                </p>
                <ul className="space-y-2">
                  {LEGAL_LINKS.map((link) => (
                    <li key={link.href}>
                      <Link
                        className="transition-colors hover:text-mint-400"
                        href={link.href}
                      >
                        {t(link.labelKey)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </nav>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-forest-850 pt-8 text-center text-[0.6875rem] text-slate-500 sm:flex-row sm:text-left">
          <div className="flex items-center gap-2">
            <span aria-hidden="true">🤍</span>
            <span>{t("landing.footerDisclaimer")}</span>
          </div>
          <div>{t("landing.footerMadeWith")}</div>
        </div>
      </Container>
    </footer>
  );
}
