"use client";

import { useLocale } from "@/src/features/settings/locale-provider";

import { NavigationPlaceholder } from "@/src/features/navigation/navigation-placeholder";

/**
 * The Profile destination.
 *
 * The Profile answers the question "how is AIVO configured for me?". The
 * sections of the profile are collected here as the features are built.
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

      <NavigationPlaceholder />
    </div>
  );
}