import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * A dynamic route reads its segment with `useLocalSearchParams`.
 *
 * Expo Router does not hand the segments of the URL to the component as a
 * `params` prop. Three routes read `params.dimension`, `params.sessionId` and
 * `params["conversationId"]` from their props, so opening any of them threw
 * "Cannot read property 'dimension' of undefined" on the simulator.
 */
const APP_DIR = resolve(__dirname, "../../app");

/** Every route file whose path holds a dynamic segment such as `[id]`. */
function dynamicRoutes(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);

    if (statSync(path).isDirectory()) {
      return dynamicRoutes(path);
    }

    const isRoute = /\.tsx$/.test(entry) && !entry.startsWith("_layout");
    const isDynamic = /\[[^\]]+\]/.test(relative(APP_DIR, path));

    return isRoute && isDynamic ? [path] : [];
  });
}

describe("the dynamic routes of the app", () => {
  const routes = dynamicRoutes(APP_DIR);

  it("finds the dynamic routes", () => {
    expect(routes.length).toBeGreaterThan(0);
  });

  it.each(routes.map((path) => [relative(APP_DIR, path), path]))(
    "%s never reads a params prop",
    (_name, path) => {
      const source = readFileSync(path, "utf8");

      expect(source).not.toMatch(/\(\s*\{\s*params\s*[,}]/);
    },
  );

  it.each(routes.map((path) => [relative(APP_DIR, path), path]))(
    "%s reads its segment with useLocalSearchParams when it reads one",
    (_name, path) => {
      const source = readFileSync(path, "utf8");
      const readsSegment = /params\s*(\.|\[)/.test(source);

      if (readsSegment) {
        expect(source).toMatch(/useLocalSearchParams/);
      }
    },
  );
});
