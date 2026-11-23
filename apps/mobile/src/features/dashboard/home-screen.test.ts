import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";

/**
 * The home screen of the health.
 *
 * The home screen used to open with the mark of the app and the name of the
 * user. The screen now carries only the numbers of the health, so the test
 * pins the absence of the hero and the presence of the charts.
 */
const HOME = "src/app/(tabs)/home/index.tsx";
const DASHBOARD = "src/features/dashboard/screens/dashboard-screen.tsx";
const RINGS = "src/features/dashboard/home/components/today-rings-card.tsx";
const SWITCH = "src/features/dashboard/components/body-metric-switch.tsx";

describe("the home screen", () => {
  it("shows no mark and no name of the user", () => {
    const home = readFileSync(join(process.cwd(), HOME), "utf8");

    expect(home).not.toContain("AnimatedIcon");
    expect(home).not.toContain("displayName");
    expect(home).not.toContain("user?.email");
  });

  it("shows the charts of the health", () => {
    const home = readFileSync(join(process.cwd(), HOME), "utf8");

    expect(home).toContain("DashboardContent");
  });

  it("shows the weight and the body mass index of the day", () => {
    const rings = readFileSync(join(process.cwd(), RINGS), "utf8");

    expect(rings).toContain("dashboard.body.metric.weight");
    expect(rings).toContain("dashboard.body.metric.bmi");
  });

  it("lets the user switch the metric of the body chart", () => {
    const dashboard = readFileSync(join(process.cwd(), DASHBOARD), "utf8");
    const control = readFileSync(join(process.cwd(), SWITCH), "utf8");

    expect(dashboard).toContain("BodyMetricSwitch");
    expect(control).toContain("BODY_METRICS");
  });
});

describe("the copy of the metrics of the body", () => {
  it("has an English sentence", () => {
    expect(en["dashboard.body.metric.weight"]).toBe("Weight");
    expect(en["dashboard.body.metric.bmi"]).toBe("BMI");
  });

  it("has a Vietnamese sentence", () => {
    expect(vi["dashboard.body.metric.weight"]).toBe("Cân nặng");
    expect(vi["dashboard.body.metric.bmi"]).toBe("Chỉ số BMI");
  });
});

describe("the trial chip of the home screen", () => {
  it("is mounted on the today view and links to the subscription", () => {
    const dashboard = readFileSync(join(process.cwd(), DASHBOARD), "utf8");
    const chip = readFileSync(
      join(process.cwd(), "src/features/billing/components/trial-chip.tsx"),
      "utf8",
    );

    expect(dashboard).toContain("<TrialChip />");
    expect(chip).toContain("/profile/subscription");
    expect(chip).toContain("subscription.trial.chip");
  });
});
