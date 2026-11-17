import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { HOME_ACTIONS } from "@/features/navigation/home-actions";
import { PLAN_SECTIONS } from "@/features/navigation/plan-sections";

/**
 * A row of a destination never opens a placeholder.
 *
 * The Plan used to list the missions as one of its sections while the route
 * rendered the "not built yet" placeholder, although the missions were
 * implemented.
 */
const APP_DIR = resolve(__dirname, "../../app/(tabs)");

/** The source of the route file of a path such as `/plan/missions`. */
function routeSource(href: string): string {
  const path = href.replace(/^\//, "");
  const candidates = [`${path}/index.tsx`, `${path}.tsx`];

  for (const candidate of candidates) {
    try {
      return readFileSync(resolve(APP_DIR, candidate), "utf8");
    } catch {
      // Try the next layout of the route.
    }
  }

  throw new Error(`No route file for ${href}`);
}

describe("the routes the destinations link to", () => {
  const linked = [
    ...PLAN_SECTIONS.map((section) => section.href),
    ...HOME_ACTIONS.map((action) => action.href),
    "/home/missions",
  ];

  it.each(linked)("%s renders a real screen", (href) => {
    expect(routeSource(href)).not.toMatch(/NavigationPlaceholder/);
  });
});
