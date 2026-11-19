"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { PrimaryCta, SignInCta } from "./cta-link";
import { Logo } from "./logo";
import { SettingsMenu } from "@/src/features/settings/settings-menu";
import { useLocale } from "@/src/features/settings/locale-provider";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { t } = useLocale();

  // The links follow the order of the sections on the page.
  const navLinks = [
    { href: "#how-it-works", label: t("nav.howItWorks") },
    { href: "#ai-coach", label: t("nav.aiCoach") },
    { href: "#features", label: t("nav.features") },
    { href: "#pricing", label: t("nav.pricing") },
    { href: "#progress", label: t("nav.progress") },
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
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        scrolled || menuOpen
          ? "border-line/80 bg-canvas/85 backdrop-blur-xl"
          : "border-transparent bg-canvas"
      }`}
    >
      <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8 lg:h-[4.5rem]">
        <Link
          className="flex items-center gap-2.5 text-[1.0625rem] font-extrabold tracking-[-0.02em] text-brand"
          href="/"
        >
          <Logo />
          AIVO
        </Link>

        <nav
          aria-label={t("a11y.primaryNavigation")}
          className="hidden items-center gap-8 lg:flex"
        >
          {navLinks.map((link) => (
            <Link
              className="text-[0.9375rem] font-medium text-brand/80 transition-colors hover:text-brand"
              href={link.href}
              key={link.href}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-5 lg:flex">
          <SignInCta className="text-[0.9375rem] font-semibold text-brand transition-opacity hover:opacity-70" />
          <PrimaryCta className="rounded-full bg-brand-surface px-5 py-2.5 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-brand-hover" />
          <SettingsMenu />
        </div>

        <button
          aria-controls="mobile-menu"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? t("a11y.closeMenu") : t("a11y.openMenu")}
          className="grid h-11 w-11 place-items-center rounded-[var(--radius-control)] border border-line text-brand lg:hidden"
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
        className={`overflow-hidden border-line/70 bg-canvas/95 backdrop-blur-xl transition-[max-height] duration-300 lg:hidden ${
          menuOpen ? "max-h-[26rem] border-t" : "invisible max-h-0"
        }`}
        id="mobile-menu"
        inert={!menuOpen}
      >
        <nav
          aria-label={t("a11y.mobileNavigation")}
          className="mx-auto flex w-full max-w-[1240px] flex-col gap-1 px-5 py-5 sm:px-8"
        >
          {navLinks.map((link) => (
            <Link
              className="rounded-[var(--radius-control)] px-3 py-3 text-base font-medium text-ink transition-colors hover:bg-mist"
              href={link.href}
              key={link.href}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-3 flex flex-col gap-3 border-t border-line pt-5">
            <PrimaryCta className="w-full rounded-full bg-brand-surface px-5 py-3.5 text-center text-base font-semibold text-white" />
            <SignInCta className="w-full rounded-full border border-line bg-surface px-5 py-3.5 text-center text-base font-semibold text-brand" />
            <div className="pt-1">
              <SettingsMenu />
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
