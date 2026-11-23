import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";

/**
 * The Home page holds two views side by side.
 *
 * "Hôm nay" carries what the user does today: the missions, the rings of the
 * day, the score and the brief. "Lịch sử theo tuần" carries the history: the
 * goal, the charts of the period (a week by default) and the insights, with
 * a way into the weekly reports.
 */
const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

const HOME = "src/app/(tabs)/home/index.tsx";
const DASHBOARD = "src/features/dashboard/screens/dashboard-screen.tsx";
const INSIGHTS = "src/features/dashboard/home/components/week-insights-card.tsx";
const HOOK = "src/features/dashboard/home/hooks/use-home-data.ts";

describe("the Home page", () => {
  it("switches between today and the weekly history with tabs", () => {
    const home = read(HOME);

    expect(home).toContain("<PageTabsHeader");
    expect(home).toContain('"dashboard.view.history"');
    expect(home).toContain('"common.today"');
  });

  it("keeps the view in the address, so a link can open the history", () => {
    expect(read(HOME)).toMatch(/params\.view === "history"/);
  });

  it("splits the dashboard into the two views", () => {
    const dashboard = read(DASHBOARD);

    expect(dashboard).toMatch(/view === "today"/);
    expect(dashboard).toMatch(/view === "history"/);
  });

  it("opens the history on the last week", () => {
    expect(read(HOOK)).toContain('useState<DashboardResponse["period"]>("7d")');
  });

  it("opens the weekly report from the insights of the week", () => {
    expect(read(INSIGHTS)).toContain("home-open-report");
    expect(read(INSIGHTS)).toContain("onOpenReport");
  });

  it("has the label of the history in both languages", () => {
    expect(vi["dashboard.view.history"]).toBe("Lịch sử theo tuần");
    expect(en["dashboard.view.history"]).toBe("Weekly history");
  });
});

/**
 * The breakdown of the score of a weekly report names every component.
 *
 * The screen used to print the raw id of the component ("workout",
 * "nutrition", "missions") inside a Vietnamese report.
 */
describe("the score breakdown of a weekly report", () => {
  it("never prints the raw id of a component", () => {
    const screen = read("src/features/weekly-report/screens/weekly-report-screen.tsx");

    expect(screen).not.toContain("label={component.id}");
  });

  it.each(["workout", "nutrition", "missions", "recovery", "activity"])(
    "names the %s component in both languages",
    (id) => {
      const key = `weeklyReport.score.component.${id}` as keyof typeof vi;

      expect(vi[key]).toBeTruthy();
      expect(en[key as keyof typeof en]).toBeTruthy();
      expect(vi[key]).not.toBe(id);
    },
  );
});
