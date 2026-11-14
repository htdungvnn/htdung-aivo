"use client";

import Link from "next/link";
import { useLocale } from "@/src/features/settings/locale-provider";

import { NavigationPlaceholder } from "@/src/features/navigation/navigation-placeholder";

/**
 * The Plan destination.
 *
 * The Plan answers the question "what should I do?". The sections of the day
 * are collected here as the features are built; the nutrition section is
 * already working.
 */
export default function PlanPage() {
  const { t } = useLocale();

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("navigation.plan")}
        </h1>
        <p className="text-[1.0625rem] text-muted">
          {t("navigation.question.plan")}
        </p>
      </header>

      <nav
        aria-label={t("nutrition.sections")}
        className="flex flex-wrap gap-2"
      >
        <Link
          className="rounded-full bg-brand-surface px-4 py-2 text-sm font-semibold text-white"
          href="/plan/nutrition"
        >
          {t("nav.nutrition")}
        </Link>
      </nav>

      <NavigationPlaceholder />
    </div>
  );
}