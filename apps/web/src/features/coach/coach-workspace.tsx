"use client";

import { usePathname } from "next/navigation";

import { useLocale } from "@/src/features/settings/locale-provider";

import { CoachTabs, coachViewOf } from "./coach-tabs";

/**
 * The shell of the Coach workspace.
 *
 * The three views of the workspace share one header and one bar of tabs, so
 * the user always knows which view they are on and can move to the other
 * one without going through the navigation.
 *
 * The bar is not shown on the chat of the coach: a conversation is its own
 * task, and a bar of tabs in the middle of a conversation would be noise.
 */
export function CoachWorkspace({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useLocale();

  const view = coachViewOf(pathname);

  return (
    <div className="flex min-h-screen flex-col gap-6 bg-canvas px-6 py-8 text-ink">
      <header className="flex flex-col gap-1">
        <p className="text-[0.6875rem] font-bold tracking-[0.14em] text-brand uppercase">
          {t("web.coach.eyebrow")}
        </p>
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("web.coach.title")}
        </h1>
        <p className="text-[1.0625rem] leading-relaxed text-muted">
          {t("web.coach.subtitle")}
        </p>
      </header>

      <CoachTabs value={view} />

      <div className="flex-1">{children}</div>
    </div>
  );
}
