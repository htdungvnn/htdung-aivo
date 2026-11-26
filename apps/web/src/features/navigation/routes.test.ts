import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { NAVIGATION_ROUTES } from "@aivo/navigation";

/**
 * The routes of the shared tree on the Web app.
 *
 * The route tree is shared by the two clients, so a route of the tree that
 * the Web app does not answer is a 404 for a user who follows a link of the
 * Mobile app, of an email or of a shared address.
 *
 * The test reads the files of the `app` folder instead of the router, so it
 * also covers the routes of the legacy paths, which answer with a redirect.
 */
const APP_ROOT = join(process.cwd(), "app");

/**
 * Every route the Web app answers.
 *
 * A route group, such as `(app)`, is not part of the address, so it is
 * removed. A dynamic segment, such as `[reportId]`, is turned into the
 * `:name` of the tree, so the two notations meet.
 */
function collectRoutes(directory: string): string[] {
  const routes: string[] = [];

  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);

    if (statSync(path).isDirectory()) {
      routes.push(...collectRoutes(path));
      continue;
    }

    if (!entry.startsWith("page.")) {
      continue;
    }

    const segments = relative(APP_ROOT, path)
      .replace(/\\/g, "/")
      .replace(/\/?page\.[^.]+$/, "")
      .split("/")
      .filter((segment) => segment.length > 0)
      // A group is not part of the address.
      .filter((segment) => !segment.startsWith("("))
      // A dynamic segment is a named parameter of the tree.
      .map((segment) =>
        segment.startsWith("[") && segment.endsWith("]")
          ? `:${segment.slice(1, -1)}`
          : segment,
      );

    routes.push(`/${segments.join("/")}`);
  }

  return routes;
}

const WEB_ROUTES = new Set(collectRoutes(APP_ROOT));

describe("the routes of the tree on the Web", () => {
  it("answers every route of the shared tree", () => {
    const missing = NAVIGATION_ROUTES.filter(
      (route) => !WEB_ROUTES.has(route.pattern),
    ).map((route) => route.pattern);

    expect(missing).toEqual([]);
  });

  it("keeps a route of the tree out of the legacy paths", () => {
    // The legacy paths answer with a redirect, so a route of the tree may
    // not be one of them: the redirect would take the user away from the
    // screen the route names.
    const legacy = collectRoutes(join(APP_ROOT, "nutrition")).concat(
      collectRoutes(join(APP_ROOT, "app")),
    );

    const conflicting = NAVIGATION_ROUTES.filter((route) =>
      legacy.includes(route.pattern),
    ).map((route) => route.pattern);

    expect(conflicting).toEqual([]);
  });

  it("gives every legacy path a redirect", () => {
    const legacyFiles = [
      join(APP_ROOT, "nutrition/page.tsx"),
      join(APP_ROOT, "nutrition/meal-plan/page.tsx"),
      join(APP_ROOT, "nutrition/recommendations/page.tsx"),
      join(APP_ROOT, "nutrition/scan/page.tsx"),
      join(APP_ROOT, "analysis/page.tsx"),
      join(APP_ROOT, "app/page.tsx"),
    ];

    for (const file of legacyFiles) {
      const source = readFileSync(file, "utf8");

      expect(source, file).toContain("permanentRedirect");
    }
  });
});
