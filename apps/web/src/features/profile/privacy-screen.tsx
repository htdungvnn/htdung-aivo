"use client";

import Link from "next/link";

import { PRIVACY_DATA_CATEGORIES } from "@aivo/settings-content";

import { LEGAL_LINKS } from "@/src/features/legal/legal-links";
import { useLocale } from "@/src/features/settings/locale-provider";

import { Panel } from "@aivo/ui";

import { ProfileScreenShell } from "./profile-shell";

/**
 * The privacy of the user.
 *
 * The screen names every category of sensitive data AIVO stores and says
 * where the user can see and change it. AIVO treats the health, the
 * nutrition, the weight and the progress of a user as sensitive data, so
 * nothing is stored that the user cannot find.
 *
 * The screen never shows the data itself: it shows the way to reach it.
 */
export function PrivacyScreen() {
  const { t } = useLocale();

  return (
    <ProfileScreenShell
      description={t("settings.privacy.description")}
      title={t("settings.privacy.title")}
    >
      <Panel title={t("settings.privacy.data")}>
        <ul className="flex flex-col">
          {PRIVACY_DATA_CATEGORIES.map((category, index) => (
            <li
              className={`flex flex-wrap items-start justify-between gap-4 py-4 ${
                index === 0 ? "" : "border-t border-line"
              }`}
              key={category.id}
            >
              <div className="flex flex-col gap-1">
                <span className="text-[1.0625rem] font-medium text-ink">
                  {t(category.labelKey)}
                </span>
                <span className="text-sm text-muted">
                  {t(category.descriptionKey)}
                </span>
              </div>

              {category.href ? (
                <Link
                  className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline"
                  href={category.href}
                >
                  {t("common.view")}
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title={t("settings.privacy.legal")}>
        <p className="text-sm text-muted">{t("settings.privacy.aiNote")}</p>
        <p className="mt-4 text-sm text-muted">
          {t("settings.privacy.legalDescription")}
        </p>
        <ul className="mt-2 flex flex-col">
          {LEGAL_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline"
                href={link.href}
              >
                {t(link.labelKey)}
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </ProfileScreenShell>
  );
}
