"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  Camera,
  Dumbbell,
  House,
  LogOut,
  MessageCircle,
  Plus,
  Scale,
  Search,
  ShieldCheck,
  UserRound,
  Utensils,
  type LucideIcon,
} from "lucide-react";

import { QUICK_ACTIONS } from "@aivo/navigation";
import { AIVO_BRAND_NAME } from "@aivo/theme";
import type { QuickActionId } from "@aivo/types";

import { logout } from "@/src/features/auth/api";
import { useAuth } from "@/src/features/auth/hooks/use-auth";
import { BrandMark } from "@/src/features/landing/components/logo";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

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
 * navigation specification asks. CSS breakpoints (768 and 1024 pixels, the
 * values of `@aivo/navigation`) pick the surface, so there is no layout flash
 * after the first paint. The information architecture stays the same
 * on every surface.
 *
 * The desktop shell follows the forest field of the brand: a translucent
 * sidebar with the mark, the plan of the subscription, the quick actions, the
 * destinations and the user at the bottom, and a top bar that carries the
 * date of the day.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { track } = useNavigationEvents();
  useEffect(() => {
    track("screen_viewed", { route: pathname });
  }, [pathname, track]);

  return (
    <div className="aivo-field min-h-screen bg-canvas">
      <SkipToContent />

      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-20 shrink-0 flex-col gap-8 border-r border-line bg-surface/80 px-3 py-6 backdrop-blur-2xl md:flex lg:w-72 lg:px-5 lg:py-8">
          <Link
            className="flex items-center gap-2.5 px-2"
            href="/home"
            onClick={() =>
              track("navigation_tab_opened", { destination: "home" })
            }
          >
            <BrandMark size={32} />
            <span className="flex flex-col leading-none">
              <span className="text-base font-extrabold tracking-tight text-ink">
                {AIVO_BRAND_NAME}
              </span>
              <span className="mt-1 text-[0.625rem] font-semibold tracking-[0.18em] text-brand uppercase">
                {useLocale().t("web.shell.tagline")}
              </span>
            </span>
          </Link>

          <TrialPanel />

          <div className="hidden lg:block">
            <QuickActions />
          </div>

          <div className="flex flex-1 flex-col justify-end gap-4">
            <PrimaryNavigation />
            <UserFooter />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />

          <main className="flex-1" id="main">
            {children}
          </main>

          <div className="sticky bottom-0 border-t border-line bg-surface px-1 py-1 md:hidden">
            <PrimaryNavigation orientation="horizontal" testIdPrefix="tab" />
          </div>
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
 * The state of the trial, as the sidebar shows it.
 *
 * The panel says nothing without a running trial, and a failed read stays
 * silent: a reminder never becomes an error banner.
 */
function TrialPanel() {
  const { t } = useLocale();
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    void import("@/src/features/billing/api")
      .then(({ getTrial }) => getTrial())
      .then((trial) => {
        if (active && trial.active && trial.daysRemaining !== null) {
          setDays(Math.max(0, trial.daysRemaining));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  if (days === null) {
    return null;
  }

  return (
    <Link
      className="hidden flex-col gap-1 rounded-[var(--radius-card)] bg-surface-alt px-4 py-3 transition-colors hover:bg-mist lg:flex"
      data-testid="shell-trial"
      href="/profile/subscription"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-brand uppercase">
          <ShieldCheck aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
          {t("web.shell.trial.title")}
        </span>
        <span className="rounded-full bg-surface px-2 py-0.5 text-[0.625rem] font-semibold text-muted">
          {t("web.dashboard.trialDays", { days })}
        </span>
      </span>
      <span className="text-xs leading-snug text-muted">
        {t("web.shell.trial.body")}
      </span>
    </Link>
  );
}

/**
 * The top bar of the signed-in area.
 *
 * The bar carries the date of the day and the search of the app. It is
 * fixed, so the context of the screen never scrolls away.
 */
function TopBar() {
  const { t } = useLocale();

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-line bg-canvas/80 px-6 backdrop-blur-xl md:h-20">
      <div className="flex flex-col leading-tight">
        <span className="text-[0.625rem] font-bold tracking-[0.14em] text-brand uppercase">
          {t("web.dashboard.eyebrow")}
        </span>
        <span className="text-sm font-semibold text-ink md:text-base">
          {t("web.dashboard.title")}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden items-center gap-2 rounded-full bg-surface-alt px-4 py-2 text-xs font-medium text-muted md:flex">
          <CalendarDays aria-hidden="true" className="h-4 w-4 text-brand" />
          {t("web.shell.today", { date: todayLabel() })}
        </span>

        <button
          aria-label={t("web.dashboard.bioToday")}
          className="grid h-10 w-10 place-items-center rounded-full bg-surface-alt text-muted transition-colors hover:text-ink"
          type="button"
        >
          <Search aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
        </button>

        <Link
          className="grid h-10 w-10 place-items-center rounded-full bg-brand text-on-brand-surface"
          href="/profile"
        >
          <UserRound aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
        </Link>
      </div>
    </header>
  );
}

/**
 * The date of the day, in the language of the browser.
 *
 * The bar shows the day the user is on, so the date is read from the device
 * and never sent by the server.
 */
function todayLabel(): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
}

/**
 * The user and the sign-out, at the bottom of the sidebar.
 */
function UserFooter() {
  const { t } = useLocale();
  const { user, logout: signOut } = useAuth();
  const router = useRouter();
  const failureMessage = useFailureMessage();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name = user?.displayName ?? t("web.shell.userFallback");

  const handleSignOut = async () => {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);
    setError(null);

    try {
      await signOut();
      router.replace("/login");
    } catch (caught) {
      setError(failureMessage(caught, "auth.signOutFailed"));
      setIsSigningOut(false);
    }
  };

  return (
    <div className="hidden flex-col gap-2 border-t border-line pt-4 lg:flex">
      <div className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] bg-surface-alt px-3 py-2.5">
        <span className="flex min-w-0 items-center gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-on-brand-surface">
            <UserRound aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-xs font-semibold text-ink">{name}</span>
            <span className="truncate text-[0.625rem] text-muted">
              {user?.email ?? ""}
            </span>
          </span>
        </span>

        <button
          aria-label={t("web.shell.signOut")}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-control)] text-muted transition-colors hover:bg-mist hover:text-ink"
          data-testid="shell-sign-out"
          disabled={isSigningOut}
          onClick={() => void handleSignOut()}
          type="button"
        >
          <LogOut aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
        </button>
      </div>

      {error ? (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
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
        className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-surface px-3 py-2.5 text-sm font-semibold text-on-brand-surface transition-colors hover:bg-brand-hover"
        data-testid="quick-actions-toggle"
        onClick={() => {
          setIsOpen(true);
          track("quick_action_opened");
        }}
        type="button"
      >
        <Plus aria-hidden="true" className="h-5 w-5 shrink-0" />
        <span>{t("web.shell.quickActions")}</span>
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
            className="flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-mist"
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
