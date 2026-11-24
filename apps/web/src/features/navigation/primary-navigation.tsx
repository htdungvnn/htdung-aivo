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

import { BrandMark } from "@/src/features/landing/components/logo";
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
 * The navigation lists the six destinations. The active destination is marked
 * by `aria-current`, by the brand colour and by a stronger icon stroke, so
 * the state never depends on the colour alone.
 */
export function PrimaryNavigation({
  orientation = "vertical",
  testIdPrefix = "nav",
}: {
  orientation?: "vertical" | "horizontal";
  /**
   * The prefix of the test id of each link. The shell renders a second copy
   * of the navigation for small screens, which needs ids of its own.
   */
  testIdPrefix?: string;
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
          : "flex flex-row items-stretch gap-0.5"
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
              "flex items-center rounded-[var(--radius-control)] font-medium transition-colors",
              // The padding of each layout is applied on its own: two
              // competing padding classes are resolved by the order of the
              // stylesheet, not by the order of the string, so an override
              // would silently lose.
              orientation === "horizontal"
                ? "min-h-11 min-w-0 flex-1 flex-col justify-center gap-0.5 px-0.5 py-1.5 text-[0.625rem] leading-tight min-[400px]:text-[0.6875rem] md:text-xs"
                : "gap-3 px-3 py-2.5 text-sm max-lg:justify-center",
              isActive
                ? "bg-surface-alt text-brand"
                : "text-muted hover:bg-surface-alt/60 hover:text-ink",
            ].join(" ")}
            data-testid={`${testIdPrefix}-${destination}`}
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
                <BrandMark />
              </span>
            ) : (
              <Icon
                aria-hidden="true"
                className="h-5 w-5 shrink-0"
                strokeWidth={isActive ? 2.2 : 1.8}
              />
            )}
            <span
              className={
                orientation === "horizontal"
                  ? "max-w-full overflow-hidden text-ellipsis whitespace-nowrap"
                  : "whitespace-nowrap max-lg:sr-only"
              }
            >
              {t(metadata.labelKey)}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
