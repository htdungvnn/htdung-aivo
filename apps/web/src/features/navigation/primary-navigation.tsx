"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ChartNoAxesCombined,
  House,
  type LucideIcon,
  UtensilsCrossed,
  UserRound,
} from "lucide-react";

import {
  DESTINATION_METADATA,
  PRIMARY_DESTINATIONS,
  resolveDestination,
} from "@aivo/navigation";
import type { PrimaryDestination } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";

import { useNavigationEvents } from "./navigation-events";

/**
 * The icon of each destination.
 *
 * The Coach destination is missing on purpose: it uses the AIVO mark instead
 * of a generic robot glyph, which is drawn by the brand component.
 */
const ICONS: Record<Exclude<PrimaryDestination, "coach">, LucideIcon> = {
  home: House,
  plan: CalendarDays,
  meals: UtensilsCrossed,
  progress: ChartNoAxesCombined,
  profile: UserRound,
};

/**
 * The primary navigation of the web app.
 *
 * The navigation lists the five destinations. The active destination is marked
 * by `aria-current`, by the brand colour and by a stronger icon stroke, so
 * the state never depends on the colour alone.
 */
export function PrimaryNavigation({
  orientation = "vertical",
}: {
  orientation?: "vertical" | "horizontal";
}) {
  const pathname = usePathname();
  const { t } = useLocale();
  const { track, surface } = useNavigationEvents();
  const active = resolveDestination(pathname);

  return (
    <nav
      aria-label={t("navigation.primary")}
      className={
        orientation === "vertical"
          ? "flex flex-col gap-1"
          : "flex flex-row items-center gap-1"
      }
    >
      {PRIMARY_DESTINATIONS.map((destination) => {
        const metadata = DESTINATION_METADATA[destination];
        const isActive = active === destination;
        const Icon = ICONS[destination as Exclude<PrimaryDestination, "coach">];

        return (
          <Link
            aria-current={isActive ? "page" : undefined}
            className={[
              "flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-sm font-medium transition-colors",
              orientation === "horizontal" ? "flex-col gap-1 py-2" : "",
              isActive
                ? "bg-mist text-brand"
                : "text-muted hover:bg-mist/50 hover:text-ink",
            ].join(" ")}
            data-testid={`nav-${destination}`}
            href={metadata.href}
            key={destination}
            onClick={() => {
              track("navigation_tab_opened", {
                destination,
                source: surface === "sidebar" ? "sidebar" : "rail",
              });
            }}
          >
            {metadata.usesBrandMark ? (
              <span
                aria-hidden="true"
                className="grid h-5 w-5 shrink-0 place-items-center"
              >
                <svg fill="none" height="18" viewBox="0 0 18 18" width="18">
                  <path
                    d="M3.5 12.5c2.6 0 3.4-3.4 5.2-4.9 1.5-1.2 3.4-1.3 5.3-1.4"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                  <circle cx="3.5" cy="12.5" fill="currentColor" r="1.6" />
                  <circle cx="14" cy="6.2" fill="currentColor" r="1.6" />
                </svg>
              </span>
            ) : (
              <Icon
                aria-hidden="true"
                className="h-5 w-5 shrink-0"
                strokeWidth={isActive ? 2.2 : 1.8}
              />
            )}
            <span>{t(metadata.labelKey)}</span>
          </Link>
        );
      })}
    </nav>
  );
}