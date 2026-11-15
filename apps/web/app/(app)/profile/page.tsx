"use client";

import Link from "next/link";

import { useLocale } from "@/src/features/settings/locale-provider";
import { SettingsMenu } from "@/src/features/settings/settings-menu";

import { NavigationPlaceholder } from "@/src/features/navigation/navigation-placeholder";

/**
 * The Profile destination.
 *
 * The Profile answers the question "how is AIVO configured for me?". The
 * theme and the language live here, because a preference belongs with the
 * other preferences and not in the header of a report.
 */
export default function ProfilePage() {
  const { t } = useLocale();

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("navigation.profile")}
        </h1>
        <p className="text-[1.0625rem] text-muted">
          {t("navigation.question.profile")}
        </p>
      </header>

      <section className="rounded-[var(--radius-panel)] border border-line bg-surface px-6 py-5">
        <SettingsMenu />
      </section>

      <Link
        className="flex items-center justify-between rounded-[var(--radius-panel)] border border-line bg-surface px-6 py-5 transition-colors hover:bg-mist"
        href="/profile/subscription"
      >
        <span className="text-[1.0625rem] font-semibold text-ink">
          {t("subscription.title")}
        </span>
        <span aria-hidden="true" className="text-muted">
          &rarr;
        </span>
      </Link>

      <NavigationPlaceholder />
    </div>
  );
}
