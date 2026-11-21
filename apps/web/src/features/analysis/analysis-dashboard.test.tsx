import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AnalysisDashboard } from "./analysis-dashboard";

const getAnalysisOverview = vi.fn();

vi.mock("./api", () => ({
  ANALYSIS_PERIODS: ["7d", "30d"],
  getAnalysisOverview: (period: string) => getAnalysisOverview(period),
}));

const series = {
  id: "body.weight",
  label: "Weight",
  unit: "kg",
  points: [
    { timestamp: "2026-11-10", value: 77 },
    { timestamp: "2026-11-11", value: 76.5 },
    { timestamp: "2026-11-12", value: 76 },
  ],
};

const movingAverageSeries = {
  id: "body.weight_ma7",
  label: "7-day average",
  unit: "kg",
  points: [
    { timestamp: "2026-11-10", value: 77 },
    { timestamp: "2026-11-11", value: 76.75 },
    { timestamp: "2026-11-12", value: 76.5 },
  ],
};

const overview = {
  period: "30d" as const,
  from: "2026-10-16",
  to: "2026-11-14",
  body: {
    currentWeightKg: 76,
    startingWeightKg: 77,
    targetWeightKg: 72,
    weightChangeKg: -1,
    weightChangePercent: -1.3,
    bmi: 24.5,
    weightMovingAverageKg: 76.5,
    weightTrend: {
      direction: "down" as const,
      absoluteChange: -1,
      percentageChange: -1.3,
      sampleCount: 3,
      confidence: "medium" as const,
    },
    weightSeries: series,
    weightMovingAverageSeries: movingAverageSeries,
    dataCompleteness: 0.3,
    sampleCount: 3,
    confidence: "medium" as const,
  },
  goal: {
    type: "weight_loss" as const,
    progressPercent: 0.4,
    startWeightKg: 80,
    targetWeightKg: 70,
    currentWeightKg: 76,
    confidence: "medium" as const,
  },
  nutrition: {
    averageCalories: 1900,
    targetCalories: 1900,
    averageProteinGrams: 110,
    targetProteinGrams: 110,
    averageCarbohydrateGrams: 210,
    averageFatGrams: 60,
    calorieAdherence: 0.8,
    proteinAdherence: 0.7,
    trackedDays: 10,
    expectedDays: 30,
    caloriesSeries: {
      id: "nutrition.calories",
      label: "Calories",
      unit: "kcal",
      points: [
        { timestamp: "2026-11-10", value: 1850 },
        { timestamp: "2026-11-11", value: 1950 },
      ],
    },
    proteinSeries: {
      id: "nutrition.protein",
      label: "Protein",
      unit: "g",
      points: [{ timestamp: "2026-11-10", value: 110 }],
    },
    macroSeries: [],
    confidence: "medium" as const,
  },
  workout: {
    completedSessions: 12,
    plannedSessions: 13,
    completionRate: 0.92,
    durationMinutes: 540,
    averageDurationMinutes: 45,
    sessionLoad: 3150,
    weeklyFrequencySeries: {
      id: "workout.sessions",
      label: "Sessions",
      unit: "sessions",
      points: [
        { timestamp: "2026-11-02", value: 3 },
        { timestamp: "2026-11-09", value: 4 },
      ],
    },
    loadSeries: {
      id: "workout.session_load",
      label: "Training load",
      unit: "AU",
      points: [{ timestamp: "2026-11-10", value: 315 }],
    },
    muscleLoad: [{ muscleGroup: "quadriceps", load: 1200 }],
    previousCompletedSessions: 10,
    frequencyTrend: {
      direction: "up" as const,
      absoluteChange: 2,
      sampleCount: 1,
      confidence: "low" as const,
    },
    confidence: "high" as const,
  },
  movement: {
    quality: 82,
    validRepRate: 0.9,
    detectedReps: 340,
    validReps: 306,
    qualityTrend: {
      direction: "up" as const,
      absoluteChange: 4,
      sampleCount: 4,
      confidence: "medium" as const,
    },
    qualitySeries: {
      id: "movement.quality",
      label: "Movement quality",
      unit: "/100",
      points: [{ timestamp: "2026-11-10", value: 82 }],
    },
    formIssues: [],
    formIssueTrends: [],
    confidence: "high" as const,
  },
  recovery: {
    state: "mostly_ready" as const,
    muscles: [],
    timeline: [{ date: "2026-11-14", state: "mostly_ready" as const }],
    missingInputs: [],
    confidence: "high" as const,
  },
  insights: [
    {
      id: "weight-trend-down",
      category: "body" as const,
      type: "neutral" as const,
      title: { key: "engineCopy.analysis.weight.title" },
      message: "Cân nặng thay đổi -1.0 kg trong kỳ.",
      evidence: [{ metric: "body.weight_change", current: -1, unit: "kg" }],
      priority: 30,
      createdAt: "2026-11-14T00:00:00.000Z",
    },
  ],
};

describe("the analysis dashboard", () => {
  beforeEach(() => {
    getAnalysisOverview.mockReset();
    getAnalysisOverview.mockResolvedValue(overview);
  });

  it("shows the weight of the user", async () => {
    render(<AnalysisDashboard />);

    await waitFor(() => {
      // The default locale of AIVO is Vietnamese, so the decimal separator
      // of the weight is a comma.
      expect(screen.getByText("76,0 kg")).toBeTruthy();
    });
  });

  it("shows the progress towards the goal", async () => {
    render(<AnalysisDashboard />);

    await waitFor(() => {
      expect(screen.getByText("40%")).toBeTruthy();
    });
  });

  it("shows the state of the recovery", async () => {
    render(<AnalysisDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Khá ổn")).toBeTruthy();
    });
  });

  it("shows the insights with their evidence", async () => {
    render(<AnalysisDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Cân nặng của bạn đang giảm")).toBeTruthy();
    });
  });

  it("asks the server again when the period changes", async () => {
    const user = userEvent.setup();

    render(<AnalysisDashboard />);

    await waitFor(() => {
      expect(getAnalysisOverview).toHaveBeenCalledWith("30d");
    });

    await user.click(screen.getByRole("button", { name: "1 tuần" }));

    await waitFor(() => {
      expect(getAnalysisOverview).toHaveBeenCalledWith("7d");
    });
  });

  it("shows the empty state of a chart without data", async () => {
    getAnalysisOverview.mockResolvedValue({
      ...overview,
      body: { ...overview.body, weightSeries: { ...series, points: [] } },
    });

    render(<AnalysisDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("analysis-chart-empty")).toBeTruthy();
    });
  });

  it("shows a missing value instead of a zero", async () => {
    getAnalysisOverview.mockResolvedValue({
      ...overview,
      body: { ...overview.body, currentWeightKg: null, bmi: null },
    });

    render(<AnalysisDashboard />);

    await waitFor(() => {
      expect(screen.getAllByText("Chưa có dữ liệu").length).toBeGreaterThan(0);
    });
  });

  it("says when there is no insight", async () => {
    getAnalysisOverview.mockResolvedValue({ ...overview, insights: [] });

    render(<AnalysisDashboard />);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Chưa có nhận xét nào. Hãy ghi nhận cân nặng, bữa ăn và buổi tập để bắt đầu.",
        ),
      ).toBeTruthy();
    });
  });

  it("shows the error state when the server fails", async () => {
    getAnalysisOverview.mockRejectedValue(new Error("Network down"));

    render(<AnalysisDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Không tải được dữ liệu phân tích")).toBeTruthy();
    });
  });
});
