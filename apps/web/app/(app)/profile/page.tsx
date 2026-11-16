"use client";

import Link from "next/link";

import { PROFILE_SECTIONS } from "@aivo/settings-content";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The Profile destination.
 *
 * The Profile answers the question "how is AIVO configured for me?". Every
 * section of the profile lives on its own screen, and the catalog of the
 * sections is shared with the Mobile app, so a feature never exists on one
 * platform and not on the other.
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

      <nav aria-label={t("navigation.profile")}>
        <ul className="flex flex-col gap-3">
          {PROFILE_SECTIONS.map((section) => (
            <li key={section.id}>
              <Link
                className="flex items-center justify-between rounded-[var(--radius-panel)] border border-line bg-surface px-6 py-5 transition-colors hover:bg-mist"
                data-testid={`profile-${section.id}-link`}
                href={section.href}
              >
                <span className="text-[1.0625rem] font-semibold text-ink">
                  {t(section.labelKey)}
                </span>
                <span aria-hidden="true" className="text-muted">
                  &rarr;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
