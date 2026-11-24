"use client";

import Link from "next/link";

/**
 * One tab of a page.
 */
export type PageTab = {
  id: string;
  label: string;
  /** The address of the tab, such as `/home?view=history`. */
  href: string;
};

/**
 * The tabs of a page with two views.
 *
 * The view lives in the URL, so a link, a reload or the back button lands on
 * the same tab. Each tab is a link: it works with the keyboard, opens in a new
 * tab and needs no script. The tabs stick to the top of the page, so they never
 * scroll away. It is the Web counterpart of `PageTabsHeader` of the Mobile
 * client.
 */
export function PageTabs({
  tabs,
  value,
  label,
  testId,
}: {
  tabs: PageTab[];
  /** The id of the current tab. */
  value: string;
  /** The name of the group, for a screen reader. */
  label: string;
  testId?: string;
}) {
  return (
    <nav
      aria-label={label}
      className="sticky top-0 z-10 -mx-6 bg-canvas/95 px-6 py-3 backdrop-blur"
      data-testid={testId}
    >
      <div className="mx-auto flex max-w-4xl gap-1 rounded-full bg-mist p-1">
        {tabs.map((tab) => {
          const active = tab.id === value;

          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "flex min-h-11 flex-1 items-center justify-center rounded-full bg-brand-surface px-4 text-sm font-semibold text-on-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  : "flex min-h-11 flex-1 items-center justify-center rounded-full px-4 text-sm font-semibold text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              }
              data-testid={testId ? `${testId}-${tab.id}` : undefined}
              href={tab.href}
              key={tab.id}
              replace
              scroll={false}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
