import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The tabs of a page are fixed at the top, at the same place on every page.
 *
 * The tabs used to be the first child of the scroll view of each page, so
 * they scrolled away with the content and every page placed them with its
 * own padding. They are now drawn by one header, above the scroll view.
 */
const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

const PAGES = [
  ["src/app/(tabs)/home/index.tsx", "<PageTabsHeader"],
  ["src/app/(tabs)/plan/index.tsx", "<PageTabsHeader"],
  ["src/app/(tabs)/meals/index.tsx", "<PageTabsHeader"],
  ["src/features/coach/screens/coach-chat-screen.tsx", "<AssistantHeader"],
  ["src/features/analysis/screens/analysis-screen.tsx", "<AssistantHeader"],
] as const;

describe("the tabs of a page", () => {
  it.each(PAGES)("%s draws its tabs above the scroll view", (file, tag) => {
    const source = read(file);
    const tabs = source.lastIndexOf(tag, source.lastIndexOf("<ScrollView"));
    const scroll = source.lastIndexOf("<ScrollView");

    expect(tabs, file).toBeGreaterThan(-1);
    expect(tabs, file).toBeLessThan(scroll);
    // The tabs never sit inside the scroll view.
    expect(source.slice(scroll), file).not.toContain(tag);
  });

  it("is the one header of every page with tabs", () => {
    expect(
      read("src/features/coach/assistant/components/assistant-header.tsx"),
    ).toContain("<PageTabsHeader");
  });
});
