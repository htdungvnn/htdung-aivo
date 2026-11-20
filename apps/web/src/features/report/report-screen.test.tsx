import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ReportScreen } from "./report-screen";

const getAnalysisOverview = vi.fn();

vi.mock("@/src/features/analysis/api", () => ({
  ANALYSIS_PERIODS: ["7d", "30d"],
  getAnalysisOverview: (period: string) => getAnalysisOverview(period),
}));

function series(id: string, unit: string, points: [string, number][]) {
  return {
    id,
    label: id,
    unit,
    points: points.map(([timestamp, value]) => ({ timestamp, value })),
  };
}

const overview = {
  period: "7d" as const,
  from: "2026-11-12",
  to: "2026-11-18",
  body: {
    currentWeightKg: 74.5,
    startingWeightKg: 75.4,
    targetWeightKg: 70,
    weightChangeKg: -0.9,
    weightChangePercent: -1.2,
    bmi: 24.1,
    weightMovingAverageKg: 74.9,
    weightTrend: { direction: "down", absoluteChange: -0.9, sampleCount: 2, confidence: "low" },
    weightSeries: series("body.weight", "kg", [["2026-11-12", 75.4], ["2026-11-18", 74.5]]),
    weightMovingAverageSeries: series("body.weight_ma7", "kg", []),
    dataCompleteness: 0.3,
    sampleCount: 2,
    confidence: "low",
  },
  goal: { type: "weight_loss", progressPercent: 0.2, startWeightKg: 76, targetWeightKg: 70, currentWeightKg: 74.5, confidence: "low" },
  nutrition: {
    averageCalories: 1843,
    targetCalories: 1900,
    averageProteinGrams: 92,
    targetProteinGrams: 110,
    averageCarbohydrateGrams: 200,
    averageFatGrams: 60,
    calorieAdherence: 0.8,
    proteinAdherence: 0.4,
    trackedDays: 5,
    expectedDays: 7,
    caloriesSeries: series("nutrition.calories", "kcal", [["2026-11-12", 1800], ["2026-11-13", 1886]]),
    proteinSeries: series("nutrition.protein", "g", [["2026-11-12", 90], ["2026-11-13", 94]]),
    macroSeries: [],
    mealPhotos: [],
    confidence: "medium",
  },
  workout: {
    completedSessions: 3,
    plannedSessions: 4,
    completionRate: 0.75,
    durationMinutes: 135,
    averageDurationMinutes: 45,
    sessionLoad: 900,
    weeklyFrequencySeries: series("workout.sessions", "sessions", []),
    loadSeries: series("workout.session_load", "AU", [["2026-11-13", 300]]),
    muscleLoad: [],
    previousCompletedSessions: 2,
    frequencyTrend: { direction: "up", absoluteChange: 1, sampleCount: 1, confidence: "low" },
    confidence: "medium",
  },
  movement: {
    quality: null, validRepRate: null, detectedReps: 0, validReps: 0,
    qualityTrend: { direction: "stable", absoluteChange: 0, sampleCount: 0, confidence: "low" },
    qualitySeries: series("movement.quality", "/100", []),
    formIssues: [], formIssueTrends: [], confidence: "low",
  },
  recovery: { state: "insufficient_data", muscles: [], timeline: [], missingInputs: [], confidence: "low" },
  insights: [],
};

describe("the report", () => {
  beforeEach(() => {
    getAnalysisOverview.mockReset();
    getAnalysisOverview.mockResolvedValue(overview);
  });

  it("opens on the last 7 days and switches to the last 30 days", async () => {
    const user = userEvent.setup();
    render(<ReportScreen />);

    await waitFor(() => expect(getAnalysisOverview).toHaveBeenCalledWith("7d"));
    await screen.findByTestId("report-summary");

    await user.click(screen.getByRole("button", { name: "1 tháng" }));

    await waitFor(() => expect(getAnalysisOverview).toHaveBeenCalledWith("30d"));
  });

  it("shows the summary of the period with its targets", async () => {
    render(<ReportScreen />);

    const summary = within(await screen.findByTestId("report-summary"));

    expect(summary.getByText("3 / 4")).toBeTruthy();
    expect(summary.getByText("1.843 / 1.900 kcal")).toBeTruthy();
    expect(summary.getByText("92 / 110 g")).toBeTruthy();
    expect(summary.getByText("5 / 7")).toBeTruthy();
  });

  it("shows one row per day, with a dash for a missing value", async () => {
    render(<ReportScreen />);

    const table = await screen.findByTestId("report-daily");
    const rows = within(table).getAllByRole("row");

    // The header row, then the days that carry data.
    expect(rows).toHaveLength(4);
    expect(within(rows[1]!).getByText("1.800")).toBeTruthy();
    expect(within(rows[2]!).getByText("300")).toBeTruthy();
    expect(within(rows[3]!).getAllByText("—").length).toBeGreaterThan(0);
  });

  it("draws the charts of the period", async () => {
    render(<ReportScreen />);

    await screen.findByTestId("report-summary");

    expect(screen.getAllByRole("img").length).toBeGreaterThanOrEqual(3);
  });

  it("says when the period has no data at all", async () => {
    getAnalysisOverview.mockResolvedValue({
      ...overview,
      body: { ...overview.body, weightSeries: series("body.weight", "kg", []) },
      nutrition: {
        ...overview.nutrition,
        caloriesSeries: series("nutrition.calories", "kcal", []),
        proteinSeries: series("nutrition.protein", "g", []),
      },
      workout: { ...overview.workout, loadSeries: series("workout.session_load", "AU", []) },
    });

    render(<ReportScreen />);

    expect(await screen.findByTestId("report-daily-empty")).toBeTruthy();
  });

  it("shows the error state when the server fails", async () => {
    getAnalysisOverview.mockRejectedValue(new Error("down"));

    render(<ReportScreen />);

    expect(await screen.findByText("Không tải được báo cáo")).toBeTruthy();
  });

  it("links to the saved weekly reports", async () => {
    render(<ReportScreen />);

    const link = await screen.findByRole("link", { name: "Báo cáo tuần đã lưu" });

    expect(link.getAttribute("href")).toBe("/progress/reports/weekly");
  });
});
