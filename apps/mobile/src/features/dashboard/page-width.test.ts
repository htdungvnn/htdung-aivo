import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The panels of the Home are as wide as the panels of every other page.
 *
 * The tab page already pads its content (`Spacing.four`) and caps its width
 * (`MaxContentWidth`). A content embedded in a tab page must therefore not pad
 * itself a second time, or every panel of that page shrinks by the padding
 * twice and shows less than the panels of the other pages.
 */
const SRC = resolve(__dirname, "../..");

function read(path: string): string {
  return readFileSync(resolve(SRC, path), "utf8");
}

/** The body of one entry of a `StyleSheet.create` call. */
function styleBlock(source: string, name: string): string {
  const match = source.match(new RegExp(`\\n\\s+${name}: \\{([^}]*)\\}`));

  if (!match) {
    throw new Error(`The style "${name}" does not exist.`);
  }

  return match[1]!;
}

describe("the width of the Home", () => {
  const source = read("features/dashboard/screens/dashboard-screen.tsx");

  it("lets the page own the horizontal padding of the dashboard", () => {
    // The body of `DashboardContent`, up to the helpers that follow it. Its
    // last `return` renders the dashboard; the earlier ones are the loading
    // and the error states.
    const content = source.slice(
      source.indexOf("export function DashboardContent"),
      source.indexOf("function hasValues"),
    );
    const root = content
      .match(/return \(\s*(?:\/\/[^\n]*\s*)*<View style=\{styles\.(\w+)\}/g)
      ?.at(-1);

    expect(root).toBeDefined();

    const rootStyle = root!.match(/styles\.(\w+)/)![1]!;

    expect(styleBlock(source, rootStyle)).not.toMatch(/padding(Horizontal|Left|Right)?:/);
  });

  it("pads the standalone dashboard once, on its scroll view", () => {
    expect(styleBlock(source, "content")).toMatch(/paddingHorizontal:/);
  });

  it("gives the Home the padding and the width of the other tab pages", () => {
    const home = read("app/(tabs)/home/index.tsx");
    const plan = read("app/(tabs)/plan/index.tsx");

    expect(styleBlock(home, "content")).toBe(styleBlock(plan, "content"));
  });
});
