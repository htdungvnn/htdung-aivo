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
 * The header is a band of the neutral field with a hairline outline under
 * it. The Clean Utility design system has no shadow and no blur: the
 * separation comes from the outline, so the header never floats above the
 * hero.
 */
export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { t } = useLocale();

  const navLinks = [
    { href: "#differences", label: t("nav.differences") },
    { href: "#features", label: t("nav.features") },
    { href: "#pricing", label: t("nav.pricing") },
    { href: "#download", label: t("nav.download") },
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
      className={`sticky top-0 z-50 w-full border-b transition-colors ${
        scrolled || menuOpen
          ? "border-utility-highest bg-utility-lowest/95"
          : "border-utility-highest/60 bg-utility-lowest/80"
      }`}
    >
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link className="flex shrink-0 items-center text-white" href="/">
          <LandingBrandLockup tagline={t("landing.brandTagline")} />
        </Link>

        <nav
          aria-label={t("a11y.primaryNavigation")}
          className="hidden items-center gap-7 whitespace-nowrap text-sm font-medium text-[#aaaaaa] lg:flex"
        >
          {navLinks.map((link) => (
            <Link
              className="transition-colors hover:text-ember-400"
              href={link.href}
              key={link.href}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/*
          The actions of the header.

          The band is sixty four pixels tall and the actions are thirty six, so
          they never grow past it. The preferences and the sign-in link only
          appear once the band has room for them: on a narrow desktop the
          header keeps the brand, the navigation and the single action, and
          everything else waits for a wider screen.
        */}
        <div className="hidden shrink-0 items-center gap-3 text-sm xl:flex xl:gap-4">
          <HeaderPreferences />
          <SignInCta className="whitespace-nowrap font-medium text-[#aaaaaa] transition-colors hover:text-white" />
          <PrimaryCta className="inline-flex items-center justify-center whitespace-nowrap rounded-[var(--radius-control)] bg-ember-500 px-4 py-2 text-[0.8125rem] font-semibold text-white transition-colors hover:bg-ember-400" />
        </div>

        {/*
          The action of a narrow desktop: the single call to action, without
          the preferences and without the sign-in link. They stay available in
          the menu.
        */}
        <div className="hidden shrink-0 lg:block xl:hidden">
          <PrimaryCta className="inline-flex items-center justify-center whitespace-nowrap rounded-[var(--radius-control)] bg-ember-500 px-4 py-2 text-[0.8125rem] font-semibold text-white transition-colors hover:bg-ember-400" />
        </div>

        {/*
          The action of a small screen: the single call to action next to the
          menu button.
        */}
        <div className="hidden shrink-0 lg:hidden">
          <PrimaryCta className="inline-flex items-center justify-center whitespace-nowrap rounded-[var(--radius-control)] bg-ember-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-ember-400" />
        </div>

        <button
          aria-controls="mobile-menu"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? t("a11y.closeMenu") : t("a11y.openMenu")}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-[var(--radius-control)] border border-utility-highest text-[#aaaaaa] xl:hidden"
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
        className={`overflow-hidden border-utility-highest bg-utility-lowest transition-[max-height] duration-300 xl:hidden ${
          menuOpen ? "max-h-[26rem] border-t" : "invisible max-h-0"
        }`}
        id="mobile-menu"
        inert={!menuOpen}
      >
        <nav
          aria-label={t("a11y.mobileNavigation")}
          className="mx-auto flex w-full max-w-[1280px] flex-col gap-1 px-5 py-5"
        >
          {navLinks.map((link) => (
            <Link
              className="rounded-[var(--radius-control)] px-3 py-3 text-base font-medium text-[#aaaaaa] transition-colors hover:bg-utility-low hover:text-white"
              href={link.href}
              key={link.href}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-3 flex flex-col gap-3 border-t border-utility-highest pt-5">
            <PrimaryCta className="w-full rounded-[var(--radius-control)] bg-ember-500 px-5 py-3.5 text-center text-base font-semibold text-white" />
            <SignInCta className="w-full rounded-[var(--radius-control)] border border-utility-highest px-5 py-3.5 text-center text-base font-semibold text-[#aaaaaa]" />
            <div className="pt-1">
              <HeaderPreferences />
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
