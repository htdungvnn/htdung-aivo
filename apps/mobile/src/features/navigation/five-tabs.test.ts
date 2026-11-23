import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The tab bar carries five destinations.
 *
 * iOS folds a sixth tab into a "More" tab, so the Progress and the Profile
 * were hidden behind a list labelled in English. At the request of the
 * product owner the Progress moved into the AI assistant, as its "Analysis"
 * view, and the fifth tab is the settings.
 */
const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("the tab bar", () => {
  it("carries five destinations and no Progress tab", () => {
    const tabs = read("src/components/app-tabs.tsx");
    const triggers = [...tabs.matchAll(/<NativeTabs\.Trigger name="([^"]+)"/g)].map(
      (match) => match[1],
    );

    expect(triggers).toEqual(["home", "plan", "coach", "meals", "profile"]);
  });

  it("names the fifth tab the settings", () => {
    const tabs = read("src/components/app-tabs.tsx");

    expect(tabs).toContain('t("navigation.profile")');
  });

  it("no longer keeps a Progress destination inside the tabs", () => {
    expect(existsSync(join(process.cwd(), "src/app/(tabs)/progress"))).toBe(false);
  });
});

describe("the analysis inside the AI assistant", () => {
  it.each([
    "src/app/(tabs)/coach/analysis/index.tsx",
    "src/app/(tabs)/coach/analysis/[dimension]/index.tsx",
    "src/app/(tabs)/coach/reports/index.tsx",
    "src/app/(tabs)/coach/reports/preferences.tsx",
    "src/app/(tabs)/coach/reports/weekly/[reportId]/index.tsx",
    "src/app/(tabs)/coach/streak/index.tsx",
  ])("has the route %s", (file) => {
    expect(existsSync(join(process.cwd(), file))).toBe(true);
  });

  it("switches between the chat and the analysis at the top of both", () => {
    expect(read("src/features/coach/screens/coach-chat-screen.tsx")).toContain(
      "AssistantHeader",
    );
    expect(read("src/features/analysis/screens/analysis-screen.tsx")).toContain(
      "AssistantHeader",
    );
  });

  it("keeps the old addresses working, such as the link of the report email", () => {
    const report = read("src/app/progress/reports/weekly/[reportId]/index.tsx");

    expect(report).toContain("Redirect");
    expect(report).toContain("/coach/reports/weekly/[reportId]");
  });
});
