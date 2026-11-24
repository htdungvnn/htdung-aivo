"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The views of the Coach workspace.
 *
 * The three views live in three addresses of the Coach destination, so a
 * link, a reload and the back button land on the same view.
 */
export type CoachView = "overview" | "guide" | "history";

/**
 * The tab bar of the Coach workspace.
 *
 * The bar lists the three views of the workspace. Each tab is a link, so it
 * works with the keyboard and opens in a new tab. The active view is marked
 * by `aria-current` and by the brand colour, so the state never depends on
 * the colour alone.
 */
export function CoachTabs({
  value,
  testId = "coach-tab",
}: {
  /** The view of the workspace the user is on. */
  value: CoachView;
  testId?: string;
}) {
  const pathname = usePathname();
  const { t } = useLocale();

  const tabs: { id: CoachView; label: string; href: string }[] = [
    {
      id: "overview",
      label: t("web.coach.tab.overview"),
      href: "/coach",
    },
    {
      id: "guide",
      label: t("web.coach.tab.guide"),
      href: "/coach/guide",
    },
    {
      id: "history",
      label: t("web.coach.tab.history"),
      href: "/coach/history",
    },
  ];

  return (
    <nav
      aria-label={t("web.coach.title")}
      className="flex flex-wrap gap-1 rounded-full bg-surface-alt p-1"
      data-testid={testId}
    >
      {tabs.map((tab) => {
        const active = tab.id === value;

        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "flex min-h-11 flex-1 items-center justify-center rounded-full bg-brand-surface px-4 text-sm font-semibold text-on-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                : "flex min-h-11 flex-1 items-center justify-center rounded-full px-4 text-sm font-semibold text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            }
            data-testid={`${testId}-${tab.id}`}
            href={tab.href}
            key={tab.id}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * The view of the Coach workspace the user is on.
 *
 * The function reads the address, so the tabs and the screen always agree.
 */
export function coachViewOf(pathname: string | null): CoachView {
  if (!pathname) {
    return "overview";
  }

  if (pathname.startsWith("/coach/guide")) {
    return "guide";
  }

  if (pathname.startsWith("/coach/history")) {
    return "history";
  }

  return "overview";
}
