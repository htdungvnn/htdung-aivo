"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { PrimaryCta, SignInCta } from "./cta-link";
import { LandingBrandLockup } from "./logo";
import { HeaderPreferences } from "@/src/features/settings/header-preferences";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The navigation of the landing page.
 *
 * The links follow the order of the sections on the page, so a visitor who
 * reads the navigation knows the order of the story before the page starts.
 *
 * The scale of the header is the scale of the brand: an eighty pixel tall
 * band, a thirty six pixel mark and a single line of links that never
 * wraps. A label that wrapped would double the height of the link and push
 * the whole header out of its band, so every link keeps its own line.
 */
export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { t } = useLocale();

  const navLinks = [
    { href: "#how-it-works", label: t("nav.howItWorks") },
    { href: "#ai-coach", label: t("nav.aiCoach") },
    { href: "#features", label: t("nav.features") },
    { href: "#progress", label: t("nav.progress") },
    { href: "#vietnam-food", label: t("nav.vietnamFood") },
    { href: "#pricing", label: t("nav.pricing") },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b backdrop-blur-md transition-colors ${
        scrolled || menuOpen
          ? "border-forest-700/60 bg-forest-900/90"
          : "border-forest-800/60 bg-forest-900/80"
      }`}
    >
      <div className="mx-auto flex h-20 w-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          className="flex shrink-0 items-center text-white"
          href="/"
        >
          <LandingBrandLockup tagline={t("landing.brandTagline")} />
        </Link>

        <nav
          aria-label={t("a11y.primaryNavigation")}
          className="hidden items-center gap-4 whitespace-nowrap text-sm font-medium text-slate-300 lg:flex xl:gap-7"
        >
          {navLinks.map((link) => (
            <Link
              className="transition-colors hover:text-mint-400"
              href={link.href}
              key={link.href}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/*
          The actions of the header.

          The band is eighty pixels tall and the actions are thirty six, so
          they never grow past it. The preferences and the sign-in link only
          appear once the band has room for them: on a narrow desktop the
          header keeps the brand, the navigation and the single action, and
          everything else waits for a wider screen.
        */}
        <div className="hidden shrink-0 items-center gap-3 text-sm xl:flex xl:gap-4">
          <HeaderPreferences />
          <SignInCta className="whitespace-nowrap font-medium text-slate-300 transition-colors hover:text-white" />
          <PrimaryCta className="inline-flex items-center justify-center whitespace-nowrap rounded-full bg-mint-500 px-4 py-2 text-[0.8125rem] font-semibold text-forest-900 shadow-md shadow-mint-500/20 transition-all duration-200 hover:bg-mint-400 active:scale-95" />
        </div>

        {/*
          The action of a narrow desktop: the single call to action, without
          the preferences and without the sign-in link. They stay available in
          the menu.
        */}
        <div className="hidden shrink-0 lg:block xl:hidden">
          <PrimaryCta className="inline-flex items-center justify-center whitespace-nowrap rounded-full bg-mint-500 px-4 py-2 text-[0.8125rem] font-semibold text-forest-900 shadow-md shadow-mint-500/20 transition-all duration-200 hover:bg-mint-400 active:scale-95" />
        </div>

        {/*
          The action of a small screen: the single call to action next to the
          menu button.
        */}
        <div className="hidden shrink-0 lg:hidden">
          <PrimaryCta className="inline-flex items-center justify-center whitespace-nowrap rounded-full bg-mint-500 px-3.5 py-2 text-xs font-semibold text-forest-900 shadow-md shadow-mint-500/20 transition-all duration-200 hover:bg-mint-400 active:scale-95" />
        </div>

        <button
          aria-controls="mobile-menu"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? t("a11y.closeMenu") : t("a11y.openMenu")}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-[var(--radius-control)] border border-forest-700 text-slate-200 xl:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          ref={menuButtonRef}
          type="button"
        >
          <span aria-hidden="true" className="relative block h-3.5 w-5">
            <span
              className={`absolute left-0 block h-0.5 w-5 rounded-full bg-current transition-transform duration-200 ${
                menuOpen ? "top-1.5 rotate-45" : "top-0"
              }`}
            />
            <span
              className={`absolute top-1.5 left-0 block h-0.5 w-5 rounded-full bg-current transition-opacity duration-200 ${
                menuOpen ? "opacity-0" : "opacity-100"
              }`}
            />
            <span
              className={`absolute left-0 block h-0.5 w-5 rounded-full bg-current transition-transform duration-200 ${
                menuOpen ? "top-3 -rotate-45" : "top-3"
              }`}
            />
          </span>
        </button>
      </div>

      <div
        className={`overflow-hidden border-forest-700/70 bg-forest-900/95 backdrop-blur-xl transition-[max-height] duration-300 xl:hidden ${
          menuOpen ? "max-h-[26rem] border-t" : "invisible max-h-0"
        }`}
        id="mobile-menu"
        inert={!menuOpen}
      >
        <nav
          aria-label={t("a11y.mobileNavigation")}
          className="mx-auto flex w-full max-w-[1280px] flex-col gap-1 px-4 py-5 sm:px-6"
        >
          {navLinks.map((link) => (
            <Link
              className="rounded-[var(--radius-control)] px-3 py-3 text-base font-medium text-slate-200 transition-colors hover:bg-forest-800"
              href={link.href}
              key={link.href}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-3 flex flex-col gap-3 border-t border-forest-700 pt-5">
            <PrimaryCta className="w-full rounded-full bg-mint-500 px-5 py-3.5 text-center text-base font-semibold text-forest-900" />
            <SignInCta className="w-full rounded-full border border-forest-600 px-5 py-3.5 text-center text-base font-semibold text-slate-200" />
            <div className="pt-1">
              <HeaderPreferences />
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
