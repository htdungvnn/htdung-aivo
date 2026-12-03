import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  PRIVACY_DATA_CATEGORIES,
  PROFILE_SECTIONS,
} from "@aivo/settings-content";

import { PLAN_SECTIONS } from "@/features/navigation/plan-sections";

/**
 * Every link of the app opens a screen that exists.
 *
 * The links are literals spread over the screens, so a moved route used to
 * break a button without any test noticing. The test collects every literal
 * a screen navigates to and resolves it against the route files of Expo
 * Router.
 */
const SRC = resolve(__dirname, "../..");
const APP = join(SRC, "app");

/**
 * Every source file of the app, tests excluded.
 */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);

    if (statSync(path).isDirectory()) {
      return sources(path);
    }

    return /\.tsx?$/.test(entry) && !/\.test\./.test(entry) ? [path] : [];
  });
}

/**
 * The entries of a directory, with the route groups such as `(tabs)` opened.
 *
 * The entries are separated by a forward slash on every platform. `join`
 * builds a path with a backslash on Windows, and the route of the app is
 * written with a forward slash, so the two never match.
 */
function entriesOf(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);

    if (/^\(.+\)$/.test(entry) && statSync(path).isDirectory()) {
      return [entry, ...entriesOf(path).map((child) => `${entry}/${child}`)];
    }

    return [entry];
  });
}

/** True when a path such as `/plan/workout/history` has a route file. */
function routeExists(path: string, dir = APP): boolean {
  const [segment, ...rest] = path.split("?")[0]!.split("/").filter(Boolean);

  if (segment === undefined) {
    return entriesOf(dir).some((entry) => /(^|\/)index\.tsx$/.test(entry));
  }

  const entries = entriesOf(dir);
  const candidates = entries.filter((entry) => {
    const name = entry.split("/").pop()!;
    const bare = name.replace(/\.tsx$/, "");

    return bare === segment || /^\[.+\]$/.test(bare);
  });

  return candidates.some((entry) => {
    const path = join(dir, entry);

    if (statSync(path).isDirectory()) {
      return routeExists(rest.join("/"), path);
    }

    return rest.length === 0 && entry.endsWith(".tsx") && !entry.includes("_layout");
  });
}

/** The literal paths a source file navigates to. */
function linksOf(source: string): string[] {
  const patterns = [
    /router\.(?:push|replace|navigate|dismissTo)\(\s*["'`](\/[^"'`$]*)["'`]/g,
    /pathname:\s*["'](\/[^"']*)["']/g,
    /<(?:Redirect|Link)[^>]*href=["'](\/[^"']*)["']/g,
  ];

  return patterns.flatMap((pattern) =>
    [...source.matchAll(pattern)].map((match) => match[1]!),
  );
}

const links = sources(SRC).flatMap((file) =>
  linksOf(readFileSync(file, "utf8")).map(
    (link) => [relative(SRC, file), link] as const,
  ),
);

describe("the links of the app", () => {
  it("finds the links of the screens", () => {
    expect(links.length).toBeGreaterThan(20);
  });

  it.each(links)("%s opens %s, which exists", (_file, link) => {
    expect(routeExists(link), link).toBe(true);
  });

  it.each([
    ...PLAN_SECTIONS.map((section) => section.href),
    ...PROFILE_SECTIONS.map((section) => section.href),
    ...PRIVACY_DATA_CATEGORIES.flatMap((category) =>
      category.href ? [category.href] : [],
    ),
  ])("the catalog link %s exists", (link) => {
    expect(routeExists(link), link).toBe(true);
  });

  it("knows a route that does not exist", () => {
    expect(routeExists("/plan/nowhere")).toBe(false);
    expect(existsSync(APP)).toBe(true);
  });
});

/**
 * A screen stays in the tab it was opened from.
 *
 * The native tab bar keeps one stack per tab. A push to the route of another
 * tab switches the tab under the user, and the back button then pops the
 * stack of that other tab instead of returning to the screen they came from.
 */
describe("the links that used to switch the tab", () => {
  const read = (file: string) => readFileSync(join(SRC, file), "utf8");

  it("returns from a workout summary to the workout home of the Plan", () => {
    const source = read("features/coach/screens/session-summary-screen.tsx");

    expect(source).toMatch(
      /router\.dismissTo\(\{\s*pathname: "\/plan", params: \{ view: "workout" \}/,
    );
    expect(source).not.toContain('router.replace("/coach")');
  });

  it("opens the workout history inside the Plan", () => {
    expect(
      read("features/coach/screens/workout-picker-view.tsx"),
    ).toContain('router.push("/plan/workout/history")');
  });

  it("opens the meal plan of the diary inside the Plan", () => {
    const source = read("features/nutrition/screens/nutrition-home-screen.tsx");

    expect(source).toContain('router.push("/plan/nutrition/meal-plan")');
    expect(source).not.toContain('router.push("/meals")');
  });

  it("opens the report preferences of the profile inside the Profile", () => {
    expect(read("features/profile/screens/preferences-screen.tsx")).toContain(
      'router.push("/profile/notifications/report")',
    );
  });

  it("returns to the diary instead of stacking a second one", () => {
    for (const file of [
      "features/nutrition/screens/nutrition-scan-screen.tsx",
      "features/nutrition/screens/nutrition-food-library-screen.tsx",
      "features/nutrition/screens/nutrition-recommendations-screen.tsx",
      "features/nutrition/screens/nutrition-meal-plan-screen.tsx",
    ]) {
      expect(read(file), file).not.toContain('router.replace("/plan/nutrition")');
    }
  });

  it("keeps the chat of the Coach under its first conversation", () => {
    // Replacing the root of the Coach tab left no way back to the chat.
    expect(read("features/coach/screens/coach-chat-screen.tsx")).not.toMatch(
      /router\.replace\(\{\s*pathname: "\/coach\/chat\/\[conversationId\]"/,
    );
  });
});
