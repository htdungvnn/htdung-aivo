"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Camera,
  Dumbbell,
  MessageCircle,
  Plus,
  Scale,
  Utensils,
  type LucideIcon,
} from "lucide-react";

import {
  QUICK_ACTIONS,
  resolveSurface,
} from "@aivo/navigation";
import type { QuickActionId } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";

import { PrimaryNavigation } from "./primary-navigation";
import { useNavigationEvents } from "./navigation-events";

/**
 * The icon of each quick action.
 */
const ACTION_ICONS: Record<QuickActionId, LucideIcon> = {
  start_workout: Dumbbell,
  log_food: Utensils,
  capture_food: Camera,
  log_weight: Scale,
  ask_aivo: MessageCircle,
};

/**
 * The shell of the signed-in area.
 *
 * The shell renders the navigation around the screen. On a desktop it is a
 * sidebar, on a tablet a rail and on a phone a bottom bar, exactly as the
 * navigation specification asks. The information architecture stays the same
 * on every surface.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { track } = useNavigationEvents();
  const [surface, setSurface] = useState<"bottom" | "rail" | "sidebar">(
    "sidebar",
  );

  // The surface follows the width of the viewport. The width is read after
  // the first paint, so the server and the client agree on the first frame.
  useEffect(() => {
    const update = () => setSurface(resolveSurface(window.innerWidth));

    update();
    window.addEventListener("resize", update);

    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    track("screen_viewed", { route: pathname });
  }, [pathname, track]);

  return (
    <div className="min-h-screen bg-canvas">
      <SkipToContent />

      <div className="flex min-h-screen">
        {surface !== "bottom" ? (
          <aside
            className={[
              "sticky top-0 flex h-screen shrink-0 flex-col gap-8 border-r border-line bg-surface",
              surface === "rail" ? "w-20 px-3 py-6" : "w-64 px-5 py-8",
            ].join(" ")}
          >
            <Link
              className="flex items-center gap-2.5 px-2"
              href="/home"
              onClick={() =>
                track("navigation_tab_opened", { destination: "home" })
              }
            >
              <span
                aria-hidden="true"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-control)] bg-brand-deep"
              >
                <svg fill="none" height="18" viewBox="0 0 18 18" width="18">
                  <path
                    d="M3.5 12.5c2.6 0 3.4-3.4 5.2-4.9 1.5-1.2 3.4-1.3 5.3-1.4"
                    stroke="var(--color-mark)"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                  <circle cx="3.5" cy="12.5" fill="var(--color-mark)" r="1.6" />
                  <circle cx="14" cy="6.2" fill="var(--color-mark)" r="1.6" />
                </svg>
              </span>
              {surface === "sidebar" ? (
                <span className="text-sm font-semibold tracking-wide text-brand">
                  AIVO
                </span>
              ) : null}
            </Link>

            <PrimaryNavigation />

            <div className="mt-auto">
              <QuickActions />
            </div>
          </aside>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex-1" id="main">
            {children}
          </main>

          {surface === "bottom" ? (
            <div className="sticky bottom-0 border-t border-line bg-surface px-3 py-2">
              <PrimaryNavigation orientation="horizontal" />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/**
 * The link that skips the navigation.
 *
 * The link is invisible until it is focused, so a keyboard user can jump
 * straight to the content of the screen.
 */
function SkipToContent() {
  const { t } = useLocale();

  return (
    <a
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius-control)] focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink focus:shadow-[var(--shadow-lift)]"
      href="#main"
    >
      {t("navigation.skipToContent")}
    </a>
  );
}

/**
 * The quick actions of the shell.
 *
 * The actions give fast access to the tasks a user does every day without
 * adding a navigation destination.
 */
export function QuickActions() {
  const { t } = useLocale();
  const { track } = useNavigationEvents();
  const [isOpen, setIsOpen] = useState(false);

  if (!isOpen) {
    return (
      <button
        aria-expanded="false"
        aria-label={t("navigation.openQuickActions")}
        className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface-alt px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:border-brand/40 hover:text-brand"
        data-testid="quick-actions-toggle"
        onClick={() => {
          setIsOpen(true);
          track("quick_action_opened");
        }}
        type="button"
      >
        <Plus aria-hidden="true" className="h-5 w-5 shrink-0" />
        <span className="hidden lg:inline">{t("navigation.quickActions")}</span>
      </button>
    );
  }

  return (
    <div
      aria-label={t("navigation.quickActions")}
      className="flex flex-col gap-1"
      role="group"
    >
      {QUICK_ACTIONS.map((action) => {
        const Icon = ACTION_ICONS[action.id];

        return (
          <Link
            className="flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-mist/50"
            data-testid={`quick-action-${action.id}`}
            href={action.href}
            key={action.id}
            onClick={() => {
              setIsOpen(false);
              track("quick_action_selected", { action: action.id });
            }}
          >
            <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>{t(`navigation.quickActions.${action.id}`)}</span>
          </Link>
        );
      })}
      <button
        className="mt-1 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm font-medium text-muted transition-colors hover:text-ink"
        onClick={() => setIsOpen(false)}
        type="button"
      >
        {t("common.dismiss")}
      </button>
    </div>
  );
}