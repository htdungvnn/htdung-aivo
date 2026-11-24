"use client";

import Link from "next/link";

import { useLocale } from "@/src/features/settings/locale-provider";
import { MissionsWidget } from "@/src/features/missions/missions-widget";

/**
 * The missions of the day.
 *
 * The missions, their progress and the streak come from the server; the
 * widget is the one of the Home, so the two screens never disagree. The
 * history of the streak has a screen of its own.
 *
 * The route lives under the Home destination, because the missions are a
 * part of the Home and not of the Plan. The former address
 * `/plan/missions` redirects here, so a link never leads nowhere.
 */
export default function HomeMissionsPage() {
  const { t } = useLocale();

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("missions.title")}
        </h1>
      </header>

      <MissionsWidget />

      <Link
        className="flex min-h-11 w-fit items-center rounded-full border border-line px-5 text-sm font-semibold text-ink hover:bg-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        data-testid="home-missions-streak"
        href="/home/streak"
      >
        {t("missions.streak.title")}
      </Link>
    </div>
  );
}
