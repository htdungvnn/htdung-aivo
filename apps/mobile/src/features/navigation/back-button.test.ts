import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Every sub page has a way back.
 *
 * The layouts hide the native header, so a screen pushed on the stack of a
 * tab must draw the back button itself. The rule is checked on the screen
 * each route renders: the route file is followed to the component it
 * imports.
 */
const SRC = resolve(__dirname, "../..");
const TABS = join(SRC, "app", "(tabs)");

/** The root of each tab: the screens that have nothing to go back to. */
const ROOTS = new Set([
  "home/index.tsx",
  "plan/index.tsx",
  "coach/index.tsx",
  "coach/chat/index.tsx",
  "coach/analysis/index.tsx",
  "meals/index.tsx",
  "profile/index.tsx",
]);

/**
 * The screens that end their flow with a button of their own instead of a
 * back button: the live session of a workout and its summary.
 */
const OWN_EXIT = new Set(["plan/workout/session.tsx", "plan/workout/summary.tsx"]);

function routes(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);

    if (statSync(path).isDirectory()) {
      return routes(path);
    }

    return entry.endsWith(".tsx") && !entry.startsWith("_layout") ? [path] : [];
  });
}

/** The source of the route and of every screen of the app it imports. */
function screenSources(route: string): string {
  const source = readFileSync(route, "utf8");
  const imports = [...source.matchAll(/from "(@\/[^"]+|\.{1,2}\/[^"]+)"/g)].map(
    (match) => match[1]!,
  );

  const screens = imports.flatMap((spec) => {
    const base = spec.startsWith("@/")
      ? join(SRC, spec.slice(2))
      : resolve(dirname(route), spec);

    for (const candidate of [`${base}.tsx`, `${base}/index.tsx`]) {
      try {
        return [readFileSync(candidate, "utf8")];
      } catch {
        // Try the next form of the import.
      }
    }

    return [];
  });

  return [source, ...screens].join("\n");
}

/** True when the screen draws a back button. */
function hasBack(source: string): boolean {
  const header = /<ScreenHeader\b(?![^>]*canGoBack=\{false\})/.test(source);
  const shell = /<ProfileScreenShell\b/.test(source);
  const redirect = /<Redirect\b/.test(source);
  // The settings of the app have their own back affordance, because they
  // carry the forest field of the settings instead of the header of a
  // destination.
  const settings = /<SettingsBackButton\b/.test(source);

  return header || shell || redirect || settings;
}

const SUB_PAGES = routes(TABS)
  .map((path) => relative(TABS, path).split(/[\\/]/).join("/"))
  .filter((path) => !ROOTS.has(path) && !OWN_EXIT.has(path));

describe("the sub pages of the app", () => {
  it("finds the sub pages", () => {
    expect(SUB_PAGES.length).toBeGreaterThan(20);
  });

  it.each(SUB_PAGES)("%s has a back button", (path) => {
    expect(hasBack(screenSources(join(TABS, path))), path).toBe(true);
  });
});
